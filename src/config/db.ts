import {Collection, MongoClient} from "mongodb";
import { AlumnoType, AsignaturaType } from "../models/types";



const client = new MongoClient("mongodb+srv://ikerhdez3_db_user:patata@cluster0.jbe92n7.mongodb.net/");

let AlumnosCollection: Collection<AlumnoType>;
let AsignaturasCollection: Collection<AsignaturaType>;


export const connectDB = async () => {
        await client.connect();

        const db = client.db("AlumnosDB");

        AlumnosCollection = db.collection<AlumnoType>("alumnos");
        AsignaturasCollection = db.collection<AsignaturaType>("asignaturas");

        console.log("Te has conectado al mondongo correctamente");
}

export const getAlumnosCollection = () => {
    return AlumnosCollection;
}

export const getAsignaturasCollection = () => {
    return AsignaturasCollection;
}