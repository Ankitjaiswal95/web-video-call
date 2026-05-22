import dotenv from "dotenv";
dotenv.config();

import express from "express";
import {createServer} from "node:http";

import {Server} from "socket.io";

import mongoose from "mongoose";
import { intializeSocket } from "./controllers/socketManager.js";

import cors from "cors";
import userRoutes from "./routes/users.routes.js";


const app = express();
const server = createServer(app);
const io = intializeSocket(server);

app.set("port" , process.env.PORT || 3000);

// Midlewares should be configured before registering routes
app.use(cors());
app.use(express.json({limit: "40kb"}));
app.use(express.urlencoded({limit: "40kb", extended: true}));

app.use("/api/v1/users", userRoutes);


// app.get("/home", (req, res) => {
//     return res.json({message: "Hello World"});
// });

const start = async () => {
    const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/zoom_meeting_db";
    const connectionDb = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
    });
    console.log(`MONGOConnected DB Host: ${connectionDb.connection.host}`);
    server.listen(app.get("port"), () => {
        console.log(`Server is running on port ${app.get("port")}`);
    });
};

start();
