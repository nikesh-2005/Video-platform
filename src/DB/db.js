import mongoose from "mongoose";
import { DataBase } from "../constants.js";
async function connectDB() {
    try{
        await mongoose.connect(`${process.env.MONGO_URI}/${DataBase}`);
        console.log('DATABASE CONNECTION SUCCESSFUL');
        
    }catch(er){
        console.log("ERROR",er);
        process.exit(1)
        
    }
}

export {connectDB}