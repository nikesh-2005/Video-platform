import { Apierror } from "../utils/errorApi.js";
import jwt from "jsonwebtoken";

const IsLoggedIn=async (req,res,next)=>{
try {
        const token=req.cookies?.accessToken || req.headers.authorization?.split(" ")[1];
    
        if(!token){
            throw new Error
        }
        
        const decoded=await jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)

        req.user=decoded;
        next()

} catch (error) {
    return res.status(400).json({message:new Apierror(400,"You are not logged in, login to use this functionality"),
        message:"You are not logged in to use this functionality"
    })
}
}

export{IsLoggedIn}