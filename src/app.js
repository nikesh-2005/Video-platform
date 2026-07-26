import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser"

const app=express()

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))

app.use(express.json({limit:"16kb"}));
app.use(express.urlencoded({extended: true, limit: "16kb"}))
app.use(express.static("public"))

app.use(cookieParser())

import UserRoutes from "./Routes/user.routes.js";
import VideoRoutes from "./Routes/video.routes.js"
import SubscriptionRoutes from "./Routes/subscription.routes.js"

app.use("/api/v1/user",UserRoutes);
app.use("/api/v1/video",VideoRoutes);
app.use("/api/v1/subscription",SubscriptionRoutes);

export default app