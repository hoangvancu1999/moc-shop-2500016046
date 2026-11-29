const crypto = require("crypto");
const admin = require("firebase-admin");

function getFirestoreDb() {
  if (!admin.apps.length) {
    const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!rawJson) {
      throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON environment variable");
    }
    const serviceAccount = JSON.parse(rawJson);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }
  return admin.firestore();
}

function verifySepayApiKey(req) {
  const expected = process.env.SEPAY_WEBHOOK_API_KEY;
  if (!expected) return false;

  const authHeader = String(req.headers["authorization"] || "").trim();
  const match = authHeader.match(/^Apikey\s+(.+)$/i);
  const provided = match ? match[1].trim() : "";
  if (!provided) return false;

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      service: "HcuGaming SePay Webhook",
      configured: Boolean(process.env.SEPAY_WEBHOOK_API_KEY && process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ success: false, message: "Method Not Allowed" });
  }

  if (!verifySepayApiKey(req)) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    const payload = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};

    // Chỉ xử lý giao dịch tiền vào
    if (payload.transferType !== "in") {
      return res.status(200).json({ success: true, ignored: true, reason: "Not incoming transfer" });
    }

    const transferAmount = Math.round(Number(payload.transferAmount || 0));
    const rawContent = String(payload.content || payload.description || "");
    const match = rawContent.match(/NAP\d{6}/i);

    if (!match) {
      return res.status(200).json({ success: true, ignored: true, reason: "No NAP code in content" });
    }

    const topupCode = match[0].toUpperCase();
    const db = getFirestoreDb();

    const result = await db.runTransaction(async (tx) => {
      const topupRef = db.collection("wallet_topups").doc(topupCode);
      const topupSnap = await tx.get(topupRef);

      if (!topupSnap.exists) {
        return { ignored: true, reason: "Topup code not found", topupCode };
      }

      const topup = topupSnap.data();
      if (topup.status === "Approved") {
        return { duplicate: true, topupCode };
      }

      const expectedAmount = Number(topup.amount || 0);
      if (transferAmount < expectedAmount) {
        tx.update(topupRef, {
          underpaidAmount: transferAmount,
          lastWebhookAtISO: new Date().toISOString()
        });
        return { ignored: true, reason: "Transfer amount less than topup amount", topupCode };
      }

      const userRef = db.collection("users").doc(topup.uid);
      const userSnap = await tx.get(userRef);
      const userData = userSnap.exists ? userSnap.data() : {};
      const currentBalance = Number(userData.balance || 0);
      const currentDeposited = Number(userData.totalDeposited || 0);

      tx.set(
        userRef,
        {
          uid: topup.uid,
          username: topup.username || userData.username || "user",
          balance: currentBalance + transferAmount,
          totalDeposited: currentDeposited + transferAmount,
          updatedAtISO: new Date().toISOString()
        },
        { merge: true }
      );

      tx.update(topupRef, {
        status: "Approved",
        approvedBy: "sepay-webhook",
        sepayTxId: payload.id || payload.referenceCode || "",
        receivedAmount: transferAmount,
        approvedAtISO: new Date().toISOString()
      });

      return { approved: true, topupCode, uid: topup.uid, addedAmount: transferAmount };
    });

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("SePay webhook error:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
