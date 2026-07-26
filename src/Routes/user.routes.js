import { Router } from "express";
import {registerUser,
    loginUser,
    LogoutUser,
    generateNewTokens,
    ChangePassword,
    changeAvatar,
    UpdateCoverImage,
    getChannelDetails,
    getUserWatchHistory,
    getUserLikedVideo
} from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { IsLoggedIn } from "../middlewares/auth.middleware.js";

const route=Router()

route.post("/register",
    upload.fields( [
    { name: 'avatar', maxCount: 1 },
    {name:'coverImage',maxCount: 1} ] )
    ,registerUser)

route.post("/login",loginUser)

route.post("/logout",IsLoggedIn,LogoutUser)

route.get("/generateAccessToken",generateNewTokens);

route.post("/changepassword",IsLoggedIn,ChangePassword);

route.post("/changeAvatar",IsLoggedIn,upload.single('avatar'),changeAvatar);

route.post("/updateCoverImage",IsLoggedIn,upload.single("coverImage"),UpdateCoverImage);

route.get("/getChannelDetails/:username",IsLoggedIn,getChannelDetails);

route.get("/WatchHistory",IsLoggedIn,getUserWatchHistory)

route.get("/getUserLikedVideo",IsLoggedIn,getUserLikedVideo)


export default route;