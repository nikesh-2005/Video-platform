import {Subscription} from "../models/subscription.model.js";
import {IsLoggedIn} from "../middlewares/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Apierror } from "../utils/errorApi.js";
import { Apiresponse } from "../utils/resposeApi.js";

const SubscribeToChannel=asyncHandler( async(req,res)=>{
    const subscriber=req.user._id;

    const {channel}=req.params;

    if(!channel){
        throw new Apierror(400,"Channel id is required");
    }

    if(channel===subscriber){
        throw new Apierror(400,"channel and subscriber cannot be same")
    }

    const IsSubscribed=await Subscription.findOne({
        channel,
        subscriber
    });


    if(IsSubscribed){
        throw new Apierror(400,"User already subscribed this channel")
    }

    const newSubscriber=await Subscription.create({
        channel,
        subscriber
    });

    if(!newSubscriber){
        throw new Apierror(500,"Could not subscribe at the moment due to internal error, try again")
    }

    return res.status(200).json(
        new Apiresponse({},200,"Subscribed successfully")
    );
});

const UnsubscribeToChannel=asyncHandler(async(req,res)=>{
    
    const subscriber=req.user._id;

    const {channel}=req.params;

    if(!channel){
        throw new Apierror(400,"Channel is required")
    }

    const Unsubscribe=await Subscription.findOneAndDelete({
        channel,
        subscriber
    });

    if(!Unsubscribe){
        throw new Apierror(400,"User is not subscribed to channel to unsubscribe")
    }

    res.status(202).json(new Apiresponse({},202,"Unsubscribed successfully"))
})



export{SubscribeToChannel,UnsubscribeToChannel};