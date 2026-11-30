import type { Types } from "mongoose";
import { User } from "../models/users.model.ts";
import { ApiError } from "../utils/api-error.ts";
import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts"
import { parseResponse } from "../utils/validate-response.ts";
import { currentUserResponseSchema } from "../schemas/auth.schema.ts";

const generateAccessToken = async (userId: Types.ObjectId) => {
    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    try {
        const accessToken = user.generateAccessToken();
        return { accessToken };
    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating access token");
    }
}

const signup = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const existingUser = await User.findOne({
        email
    })

    if (existingUser) {
        throw new ApiError(409, "User with email already exist");
    }

    const user = await User.create({
        email,
        password
    })

    user.save();

    const createdUser = await User.findById(user._id);

    if (!createdUser) {
        throw new ApiError(500, "Something wet wrong while creating user")
    }

    const { accessToken } = await generateAccessToken(createdUser._id);

    req.session = {
        jwt: accessToken
    };
    return res.status(201).json(new ApiResponse(200, { user: createdUser }, "User registered successfull"))
})

const signin =  asyncHandler(async(req, res)=>{
    const {email, password} = req.body;

    const exsistingUser = await User.findOne({email});
    if(!exsistingUser){
        throw new ApiError(404, "Invalid credentials");
    }

    const isPasswordCorrect = await exsistingUser.isPasswordCorrect(password);
    if(!isPasswordCorrect){
        throw new ApiError(401, "Invalid credentials");
    }

    const { accessToken } = await generateAccessToken(exsistingUser._id);

    req.session = {
        jwt: accessToken
    };
    return res.status(201).json(new ApiResponse(200, { user: exsistingUser }, "User signin successfull"))
})

/**
 * GET /api/users/currentuser
 *
 * Always 200: a signed-out visitor gets `currentUser: null`, not a 401, so a
 * frontend can ask "who am I?" on page load without handling an error.
 * The identity is set by authMiddleware, which verifies the JWT and confirms
 * the user still exists in the database.
 */
const getCurrentUser = asyncHandler(async (req, res) => {
    const body = parseResponse(currentUserResponseSchema, {
        currentUser: req.currentUser ?? null,
    });

    return res.status(200).json(new ApiResponse(200, body, "Current user fetched"));
})

/**
 * POST /api/users/signout
 *
 * Setting `req.session = null` makes cookie-session send a Set-Cookie that
 * expires the session cookie, so the browser drops the JWT.
 *
 * No auth required and always 200: signing out when already signed out is a
 * no-op, not an error.
 */
const signout = asyncHandler(async (req, res) => {
    req.session = null;

    return res.status(200).json(new ApiResponse(200, {}, "User signed out successfully"));
})

export {
    signup,
    signin,
    getCurrentUser,
    signout
}