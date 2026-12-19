import { connect } from "mongoose"
import env from "../libs/env"
import { FastifyInstance } from "fastify"

export const dbConnection = async (server: FastifyInstance) => {
  try {
    const dbUrl = env.DATABASE_URL;

    await connect(dbUrl);
    server.log.info("Database connected");
  } catch (error) {
    server.log.error(error);
  }
}
