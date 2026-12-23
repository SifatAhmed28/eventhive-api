import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";

const startServer = async () => {
    try {
        await initDB();

        app.listen(config.port, () => {
            console.log(`Server listening on PORT : ${config.port}`);
        });
    } catch (error) {
        console.error("Failed to start server", error);
        process.exit(1);
    }
};

startServer();
