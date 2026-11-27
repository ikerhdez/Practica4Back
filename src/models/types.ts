import {ObjectId} from "mongodb";

export type AlumnoType = {
    _id?: ObjectId;
    nombre: string;
    edad: number;
    email: string;
    asignaturas: AsignaturaType[] | ObjectId[] | string[];
}

export type AlumnoTypePatch = {
    nombre?: string;
    edad?: number;
    email?: string;
    asignaturas?: AsignaturaType[] | ObjectId[] | string[];
}

export type AsignaturaType = {
    _id?: ObjectId;
    nombre: string;
    creditos: number;
    curso: number;
    alumnos: AlumnoType[] | ObjectId[] | string[];
}

export type AsignaturaTypePatch
 = {
    nombre?: string;
    creditos?: number;
    curso?: number;
    alumnos?: AlumnoType[] | ObjectId[] | string[];
}

