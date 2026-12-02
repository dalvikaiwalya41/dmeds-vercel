const { MongoClient } = require("mongodb");

let cachedClient = null;

async function getDatabase() {
  if (!cachedClient) {
    cachedClient = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 3
    });
    await cachedClient.connect();
  }
  return cachedClient.db("dmeds");
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const db = await getDatabase();
    const donations = db.collection("donations");

    if (req.method === "GET") {
      const list = await donations.find({}).sort({ createdAt: -1 }).limit(100).toArray();
      return res.status(200).json(list);
    }

    if (req.method === "POST") {
      const newDonation = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      newDonation.createdAt = new Date().toISOString();
      const result = await donations.insertOne(newDonation);
      return res.status(201).json({ insertedId: result.insertedId, ...newDonation });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};