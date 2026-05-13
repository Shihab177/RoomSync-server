const express = require("express");
const cors = require("cors");
const app = express();
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const nodemailer = require("nodemailer");
const port = process.env.PORT || 7000;
//mid
app.use(cors());
app.use(express.json());
//
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.3svvryn.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)

    const roommateCollection = client
      .db("roommateFinderDB")
      .collection("roommateListings");
    //
    app.get("/roommates", async (req, res) => {
      const email = req.query.email;

      let result;
      if (email) {
        result = await roommateCollection.find({ email }).toArray();
      } else {
        result = await roommateCollection.find().toArray();
      }

      res.send(result);
    });
    //
    app.get("/featured-roommates", async (req, res) => {
      const result = await roommateCollection
        .find({ availability: "Available" })
        .limit(6)
        .toArray();
      res.send(result);
    });
    //
    app.get("/roommates/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await roommateCollection.findOne(query);
      res.send(result);
    });
    //
    app.post("/roommates", async (req, res) => {
      const newRoommateData = { ...req.body, likeCount: 0 };
      const result = await roommateCollection.insertOne(newRoommateData);
      res.send(result);
    });
    //like post
    app.patch("/roommates/:id/like", async (req, res) => {
      const id = req.params.id;
      const result = await roommateCollection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $inc: { likeCount: 1 } },
        { returnDocument: "after" },
      );

      res.send(result);
    });
    //
    app.patch("/roommates/:id", async (req, res) => {
      const updatedData = req.body;
      const { id } = req.params;

      const result = await roommateCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData },
        { upsert: true },
      );
      res.send(result);
    });
    //
    app.delete("/roommates/:id", async (req, res) => {
      const id = req.params.id;
      const result = await roommateCollection.deleteOne({
        _id: new ObjectId(id),
      });
      res.send(result);
    });
    app.post("/send-message", async (req, res) => {
      const { name, email, subject, message } = req.body;

      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          replyTo: email,
          to: process.env.EMAIL_USER,
          subject: subject,
          text: `
Name: ${name}
Email: ${email}

Message:
${message}
  `,
        };

        await transporter.sendMail(mailOptions);
          
        res.status(200).send({ success: true, message: "Email sent!" });
      } catch (error) {
        res.status(500).send({ success: false, error: error.message });
      }
    });

    // Send a ping to confirm a successful connection

    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!",
    );
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);
//
app.get("/", (req, res) => {
  res.send("simple roommate finder server");
});
app.listen(port, (req, res) => {
  console.log("roommate server is running on port", port);
});
