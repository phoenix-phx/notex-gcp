import { Firestore } from "@google-cloud/firestore";
import dotenv from "dotenv";
import { readFileSync } from "fs";

dotenv.config();

let firestore;
const databaseId = process.env.FIRESTORE_DATABASE_ID || undefined;

if (process.env.FIRESTORE_KEY){
    // local mode
    const keyPath = process.env.FIRESTORE_KEY;
    const credentials = JSON.parse(readFileSync(keyPath, 'utf8'));

    const options = {
        projectId: credentials.project_id,
        credentials: {
            client_email: credentials.client_email,
            private_key: credentials.private_key,
        },
    };

    if (databaseId) {
        options.databaseId = databaseId;
    }

    firestore = new Firestore(options);
    console.log("Firestore init in local mode");
}
else {
    // GCP mode
    const options = {};
    if (databaseId) {
        options.databaseId = databaseId;
    } 
    firestore = new Firestore(options);
    console.log("Firestore init in GCP mode");
}

export const notesCollection = firestore.collection("notes");