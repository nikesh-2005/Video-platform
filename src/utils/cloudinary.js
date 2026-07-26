import { v2 as cloudinary } from 'cloudinary';
import fs from "fs";


cloudinary.config({ 
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY, 
  api_secret:  process.env.CLOUDINARY_API_SECRET
});

async function uploadFileOnCloudinary(localFilepath){
   try{ 
    if(!localFilepath)return null;

    const response = await cloudinary.uploader
    .upload(localFilepath ,{resource_type: 'auto'})
    fs.unlinkSync(localFilepath);
    return response
}catch(er){
    fs.unlinkSync(localFilepath);
    return null;
}
}

async function DeleteFileOnCloudinary(public_id){
   return await cloudinary.uploader
    .destroy(public_id)
}



export {uploadFileOnCloudinary,DeleteFileOnCloudinary}