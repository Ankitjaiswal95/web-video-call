import httpStatus from "http-status";
import bcrypt ,{hash} from "bcrypt";
import crypto from "crypto";
import {User} from "../models/user.model.js";
import {Meeting} from "../models/meeting.model.js";

const login = async (req, res) => {
    const { username, password } = req.body;
    if(!username || !password){
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Username and password are required" });
    }


   try{
    const user = await User.findOne({ username });
    if(!user){
        return res.status(httpStatus.NOT_FOUND).json({ message: "User not found" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if(isPasswordValid){
        let token = crypto.randomBytes(20).toString("hex");
        user.token = token;
        await user.save();
        return res.status(httpStatus.OK).json({ message: "Login successful", token });
    } else {
        return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid password" });
    }

   }catch(error){
    console.error("Error logging in user:", error);
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Internal server error" });
   }
};


const register = async (req, res) => {
    const { name, username, password } = req.body;

    try{
        const exitingUser = await User.findOne({ username });
        if(exitingUser){
            return res.status(httpStatus.FOUND).json({ message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password ,10);
        const newUser = new User({
            name: name,
            username: username,
            password: hashedPassword,
        });

        await newUser.save();
        return res.status(httpStatus.CREATED).json({ message: "User registered successfully" });

    }catch(e){
       res.json({ message: "Error registering user", error: e.message });
    }
};  

const getUserHistory = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await User.findOne({ token });
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User not found" });
        }

        const meetings = await Meeting.find({ user_id: user.username });
        return res.status(httpStatus.OK).json(meetings);
    } catch (e) {
        console.error("Error fetching history:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Error fetching history" });
    }
};

const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    try {
        const user = await User.findOne({ token });
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User not found" });
        }

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code,
        });
        await newMeeting.save();
        return res.status(httpStatus.CREATED).json({ message: "Meeting added to history" });
    } catch (e) {
        console.error("Error adding history:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Error adding meeting to history" });
    }
}; 



export { login, register, getUserHistory, addToHistory };


