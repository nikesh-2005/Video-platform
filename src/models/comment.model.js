import mongoose,{Schema} from "mongoose";

const CommentSchema=new Schema({
    comment:{
        type:String,
        required:true
    },
    User:{
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true

    },
    Video:{
        type:Schema.Types.ObjectId,
        ref:"Video",
        required:true

    }
},{timestamps:true});

const ReplyCommentSchema=new Schema({
    replycomment:{
        type:String,
        required:true
    },
    CommentRepliedTo:{
        type:Schema.Types.ObjectId,
        ref:"Comment",
        required:true

    },
    User:{
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true

    },
},{timestamps:true});

const Comment=mongoose.model("Comment",CommentSchema)

const ReplyComment=mongoose.model("ReplyComment",ReplyCommentSchema)

export{Comment,ReplyComment}