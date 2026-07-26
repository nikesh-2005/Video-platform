import mongoose,{Schema} from "mongoose";

const LikeSchema=new Schema({
    Video:{
        type:Schema.Types.ObjectId,
        ref:"Video"
    },
    User:{
        type:Schema.Types.ObjectId,
        ref:"User"
    }
},{timestamps:true});

export const Like=mongoose.model("Like",LikeSchema)