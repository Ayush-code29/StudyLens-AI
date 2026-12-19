import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

import routes from "./routes/index.js";

import {
  notFoundMiddleware
} from "./middlewares/not-found.middleware.js";

import {
  errorMiddleware
} from "./middlewares/error.middleware.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: [
      "GET",
      "POST",
      "PATCH",
      "PUT",
      "DELETE",
      "OPTIONS"
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization"
    ]
  })
);

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb"
  })
);

app.use(cookieParser());

app.use("/api/v1", routes);

app.use(notFoundMiddleware);

app.use(errorMiddleware);