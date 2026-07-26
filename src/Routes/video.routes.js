import { upload } from "../middlewares/multer.middleware.js";
import { IsLoggedIn } from "../middlewares/auth.middleware.js";
import { Router } from "express";
import { VideoUpload,GetVideo ,DeleteVideo,MakeVideoPrivate,MakeVideoPublic, LikeVideo,ReplyOnComment,CommentOnVideo,HomePage } from "../controllers/video.controller.js";

const route=Router();

route.post("/upload",IsLoggedIn,
    upload.fields([
        {
            name:"video",     maxCount:1
        },
         {
            name:"thumbnail",     maxCount:1
        }
    ]),VideoUpload);

route.get("/getVideo/:vid_id",IsLoggedIn,GetVideo);

route.delete("/deleteVideo/:VidId",IsLoggedIn,DeleteVideo);

route.patch("/private-Video/:VidId",IsLoggedIn,MakeVideoPrivate);

route.patch("/public-Video/:VidId",IsLoggedIn,MakeVideoPublic);

route.post("/like/:VidId",IsLoggedIn,LikeVideo);

route.post("/comment/:VidId",IsLoggedIn,CommentOnVideo);

route.post("/reply/:comment",IsLoggedIn,ReplyOnComment);

route.get("/home/:vid_id",HomePage);



export default route;