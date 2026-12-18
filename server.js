


import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { Messagemodel, usermodel, otpmodel } from "./model.js";
import jwt from "jsonwebtoken";
import { Server as SocketIo } from "socket.io";
import { createServer } from "http";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { Resend } from 'resend';
import { customAlphabet } from "nanoid";
import path from "path";

dotenv.config();

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

const allowedOrigins = [
    "http://localhost:5173",
    "https://chat-app-production-b20a58eb.up.railway.app/login/"
];

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true
    })
);
const resend = new Resend(process.env.RESEND_KEY);

const SECRET = process.env.JWT_SECRET;

mongoose.connect(process.env.MONGO_URI).catch(err => console.log(err));




app.post("/api/v1/signup", async (req, res) => {
    const { firstname, lastname, email, password } = req.body;

    if (!firstname || !lastname || !email || !password) {
        return res.status(400).send({
            status: "error",
            message: "Required Parameter Missing"
        });
    }

    try {
        const password_hash = await bcrypt.hash(password, 12);

        await usermodel.create({
            firstname,
            lastname,
            email,
            password: password_hash
        });

        res.status(201).send({
            status: "Success",
            message: "Signup Successfully"
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).send({
                status: "error",
                message: "User already exists with this email"
            });
        }

        console.log("Signup Error:", error.message);

        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        });
    }
});


app.post("/api/v1/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send({
            status: "error",
            message: "Required Parameter Missing"
        });
    }

    try {
        const user = await usermodel.findOne({ email }).select("+password");

        if (!user) {
            return res.status(404).send({
                status: "error",
                message: "User not found with this email"
            });
        }

        const isPassword = await bcrypt.compare(password, user.password);

        if (!isPassword) {
            return res.status(401).send({
                status: "error",
                message: "Password did not match"
            });
        }

        const userData = {
            _id: user._id,
            firstname: user.firstname,
            lastname: user.lastname,
            email: user.email
        };


        const token = jwt.sign(
            { userId: user._id },
            SECRET,
            { expiresIn: "1d" }
        );

        res.cookie("Token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 24 * 60 * 60 * 1000,
            path: "/"
        });

        return res.status(200).json({
            status: "Success",
            user: userData,
            message: "Login Successfully"
        });

    } catch (error) {
        console.log("Login Error:", error.message);

        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        });
    }
});

app.post("/api/v1/forget-password", async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).send({
            status: "error",
            message: "Email is required"
        });
    }
    try {
        const user = await usermodel.findOne({ email })

        if (!user) {
            return res.status(404).send({
                status: "error",
                message: "User not found with this email"
            });
        }

        const nanoid = customAlphabet('1234567890', 6);
        const otp = nanoid();
        const otphash = await bcrypt.hash(otp, 12)


        await otpmodel.create({
            email
            , otp: otphash,
            isUsed: false,
        })

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset OTP</title>
</head>

<body style="
    margin: 0;
    padding: 0;
    background-color: #f4f6f9;
    font-family: Arial, Helvetica, sans-serif;
">

    <table width="100%" cellpadding="0" cellspacing="0"
        style="background-color: #f4f6f9; padding: 40px 15px;">

        <tr>
            <td align="center">

                <table width="100%" cellpadding="0" cellspacing="0"
                    style="
                        max-width: 500px;
                        background-color: #ffffff;
                        border-radius: 12px;
                        overflow: hidden;
                    ">

                    <!-- Header -->
                    <tr>
                        <td align="center"
                            style="
                                background-color: #4f46e5;
                                padding: 30px 20px;
                                color: #ffffff;
                            ">
                            <h1 style="
                                margin: 0;
                                font-size: 26px;
                            ">
                                Chat App
                            </h1>

                            <p style="
                                margin: 8px 0 0;
                                font-size: 14px;
                            ">
                                Password Reset Request
                            </p>
                        </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                        <td style="padding: 35px 30px;">

                            <h2 style="
                                color: #1f2937;
                                font-size: 22px;
                                margin-top: 0;
                            ">
                                Forgot your password?
                            </h2>

                            <p style="
                                color: #6b7280;
                                font-size: 15px;
                                line-height: 1.7;
                            ">
                                We received a request to reset your
                                password. Use the OTP below to verify
                                your identity and continue.
                            </p>

                            <!-- OTP -->
                            <div style="
                                background-color: #f3f4f6;
                                border: 1px dashed #4f46e5;
                                border-radius: 10px;
                                padding: 20px;
                                text-align: center;
                                margin: 25px 0;
                            ">

                                <p style="
                                    margin: 0 0 10px;
                                    color: #6b7280;
                                    font-size: 13px;
                                ">
                                    YOUR VERIFICATION CODE
                                </p>

                                <h1 style="
                                    margin: 0;
                                    color: #4f46e5;
                                    font-size: 36px;
                                    letter-spacing: 10px;
                                ">
                                    ${otp}
                                </h1>

                            </div>

                            <p style="
                                color: #6b7280;
                                font-size: 14px;
                                line-height: 1.6;
                            ">
                                This OTP is valid for
                                <strong>5 minutes</strong>.
                                Please do not share this code with anyone.
                            </p>

                            <p style="
                                color: #6b7280;
                                font-size: 14px;
                                line-height: 1.6;
                            ">
                                If you didn't request a password reset,
                                you can safely ignore this email.
                            </p>

                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td align="center"
                            style="
                                background-color: #f9fafb;
                                padding: 20px;
                                border-top: 1px solid #e5e7eb;
                            ">

                            <p style="
                                margin: 0;
                                color: #9ca3af;
                                font-size: 12px;
                            ">
                                © 2026 MyApp. All rights reserved.
                            </p>

                            <p style="
                                margin: 8px 0 0;
                                color: #9ca3af;
                                font-size: 12px;
                            ">
                                This is an automated email.
                                Please do not reply.
                            </p>

                        </td>
                    </tr>

                </table>

            </td>
        </tr>

    </table>

</body>
</html>`


        resend.emails.send({
            from: 'onboarding@resend.dev',
            to: email,
            subject: 'Reset Password',
            html: html
        });

        res.status(200).send({ status: "Success", message: "OTP sent to Your email" })


    } catch (error) {
        console.log("Forget Password Error:", error.message, error);

        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        })

    }

})

// ===== AUTH MIDDLEWARE =====
app.use("/api/v1/*splat", (req, res, next) => {
    const token = req.cookies?.Token;

    if (!token) {
        return res.status(401).json({ message: "Unauthorized: Token not found" });
    }

    jwt.verify(token, SECRET, (err, decodedData) => {
        if (err) {
            res.clearCookie("Token", {
                httpOnly: true,
                secure: false,
                sameSite: "lax"
            });

            return res.status(401).json({
                message: err.name === "TokenExpiredError" ? "Token expired" : "Invalid token"
            });
        }

        console.log("DECODED:", decodedData);

        const { iat, exp, ...userData } = decodedData;

        req.user = {
            ...userData,
            _id: userData._id || userData.id || userData.userId || userData.user?._id
        };

        if (!req.user._id) {
            return res.status(401).json({ message: "Unauthorized: User ID not found in token" });
        }

        next();
    });
});

// ===== SEND MESSAGE =====
app.post("/api/v1/chat/:id", async (req, res) => {
    try {
        const { message, file } = req.body || {};
        const receiverID = req.params.id;
        const senderID = req.user._id;

        if (!message?.trim() && !file) {
            return res.status(400).send({ status: "error", message: "Message or File is Required" });
        }

        if (!mongoose.isValidObjectId(receiverID)) {
            return res.status(400).send({ status: "error", message: "Invalid receiver ID" });
        }

        const result = await Messagemodel.create({
            from: senderID,
            to: receiverID,
            message,
            file: file || null
        });

        const conversation = await Messagemodel.findById(result._id)
            .populate("from", "firstname lastname email")
            .populate("to", "firstname lastname email");

        res.status(200).send({ status: "Success", message: "Message sent Successfully", conversation });

    } catch (error) {
        console.log("Send Message Error:", error);
        res.status(500).send({ status: "error", message: "Internal Server Error" });
    }
});
// ===============================
// LOGOUT
// ===============================

app.post("/api/v1/logout", (req, res) => {
    res.clearCookie("Token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax"
    });

    res.send({
        status: "Success",
        message: "Logout Successfully"
    });
});

// ===============================
// CURRENT USER
// ===============================
app.get("/api/v1/me", (req, res) => {
    return res.status(200).json({
        message: "User authenticated successfully",
        user: req.user
    });
});



// ===============================
// ALL USERS
// ===============================

app.get("/api/v1/users", async (req, res) => {
    try {
        const users = await usermodel.find({
            _id: { $ne: req.user._id }
        }).select("-password");

        res.send({
            status: "Success",
            users
        });

    } catch (error) {
        console.log("Users Error:", error.message);

        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        });
    }
});


app.get("/api/v1/user-details/:id", async (req, res) => {
    const userId = req.params.id;
    try {
        const user = await usermodel.findById(userId, "Firstname Lastname Email");
        if (!user) {
            return res.status(404).send({
                status: "error",
                message: "User not found"
            });
        }
        res.send({
            status: "Success",
            user
        });
    } catch (error) {
        console.log("User Details Error:", error.message);
        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        });
    }
});
// ===============================
// SEND MESSAGE
// ===============================


app.post("/api/v1/chat/:id", async (req, res) => {
    const { message, file } = req.body || {};

    let receiverID = req.params.id;
    let senderID = req.user._id;

    if (!message && !file) {
        res.status(400).send({ status: "error", message: "Message or File is Required" })
        return;
    }


    try {
        console.log("params:", req.params, "body:", req.body)
        let result = await Messagemodel.create({
            from: senderID,
            to: receiverID,
            message: message,
            file: file || null
        })

        let conversation = await Messagemodel.findById(result._id)
            .populate("from", "firstname lastname email")
            .populate("to ", "firstname lastname email")
            .exec();

        res.status(200).send({ status: "Success", message: "Message sent Successfully", conversation })
    } catch (error) {
        console.log("Send Message Error:", error.message);
        console.log("WAJAH:", JSON.stringify(error.response?.data), "BHEJA:", error.config?.data);
        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        })
    }
})


// ===============================
// GET CONVERSATION
// ===============================

app.get("/api/v1/conversation/:id", async (req, res) => {
    const receiverID = req.params.id;
    const senderID = req.user._id;

    try {
        const conversation = await Messagemodel.find({
            $or: [
                {
                    from: senderID,
                    to: receiverID
                },
                {
                    from: receiverID,
                    to: senderID
                }
            ]
        })
            .populate("from", "firstname lastname email")
            .populate("to", "firstname lastname email")
            .sort({ createdAt: 1 });

        res.status(200).send({
            status: "Success",
            message: "Messages Found",
            conversation
        });

    } catch (error) {
        console.log("Conversation Error:", error.message);

        res.status(500).send({
            status: "error",
            message: "Internal Server Error"
        });
    }
});


const server = createServer(app);


const io = new SocketIo(server, {
    cors: {
        origin: "http://localhost:5173",
        credentials: true
    }
});

io.on("connection", (socket) => {
    console.log("Client Connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client Disconnected:", socket.id);
    });
});

// ===============================
// DATABASE + SERVER START
// ===============================

const __dirname = path.resolve();
const __frontend = path.join(__dirname, './chat/dist')
app.use('/', express.static(__frontend))
app.use("/*splat", express.static(__frontend))

const PORT = process.env.PORT || 5000;
server.listen(PORT, "0.0.0.0", () => {
    console.log("Server started on port " + PORT + "");
});



mongoose.connection.on('connected', function () {//connected
    console.log("Mongoose is connected");
});

mongoose.connection.on('disconnected', function () {//disconnected
    console.log("Mongoose is disconnected");
});

mongoose.connection.on('error', function (err) {//any error
    console.log('Mongoose connection error: ', err);
});

