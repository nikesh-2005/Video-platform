import { IsLoggedIn } from "../middlewares/auth.middleware.js";
import { SubscribeToChannel,UnsubscribeToChannel } from "../controllers/subscribe.controller.js";
import { Router } from "express";

const route=Router();

route.post("/subscribe/:channel",IsLoggedIn,SubscribeToChannel);
route.post("/unsubscribe/:channel",IsLoggedIn,UnsubscribeToChannel);


export default route;