import { AlumnoType, AlumnoTypePatch, AsignaturaType, AsignaturaTypePatch } from "../models/types";

import { getAlumnosCollection, getAsignaturasCollection} from "../config/db";
import { ObjectId } from "mongodb";

const checkAlumnoExiste = async (alumnos: ObjectId[]) => {
    const collection = getAlumnosCollection();
    const alumnosQueExisten = await collection.find({ _id: { $in: alumnos } }).toArray();
    if (alumnosQueExisten.length !== alumnos.length) {
        throw new Error("Algunos alumnos no existen")
    }
}





const checkAsignaturasExisten = async (asignaturas: ObjectId[]) => {
    const collection = getAsignaturasCollection();
    const asignaturasQueExisten = await collection.find({ _id: { $in: asignaturas } }).toArray();
    if (asignaturasQueExisten.length !== asignaturas.length) {
        throw new Error("Algunas asignaturas no existen")
    }
}

export const resolvers = {
    Query: {
        alumnos: async () => {
            const collection = getAlumnosCollection();

            return await collection.find().toArray();
        },
        alumno: async (_:unknown, args: { id:string}) => {

            const collection = getAlumnosCollection();

            return await collection.findOne({
                _id: new ObjectId(args.id)
         });
            
        },
        alumnosPorEdad: async (_:unknown, args: { edad:number}) => {
            const collection = getAlumnosCollection();

            return await collection.find({
                edad: args.edad
            }).toArray();

        },
        asignaturas: async () => {
            const collection = getAsignaturasCollection();

            return await collection.find().toArray();
        },
        asignatura: async (_:unknown, args: { id:string}) => {
            const collection = getAsignaturasCollection();

            return await collection.findOne({
                _id: new ObjectId(args.id)
         });
        },
        asignaturasPorCurso: async (_:unknown, args: { curso:number}) => {
            const collection = getAsignaturasCollection();

            return await collection.find({
                curso: args.curso
            }).toArray();
        },
        alumnosPorAsignatura: async (_:unknown, args: { asignaturaId:string}) => {
            const collection = getAlumnosCollection();

            return await collection.find({
                asignaturas: new ObjectId(args.asignaturaId)
            }).toArray();
        },
        asignaturasPorAlumno: async (_:unknown, args: { alumnoId:string}) => {
            const collection = getAsignaturasCollection();

            return await collection.find({
                alumno: new ObjectId(args.alumnoId)
            }).toArray();
        }
    },
    Mutation: {
        crearAlumno: async (_:unknown, args: { input: AlumnoType}) => {
            const collection = getAlumnosCollection();

            const nuevoAlumno: AlumnoType = {
                ...args.input,
                asignaturas: args.input.asignaturas.map(idAsignatura => new ObjectId(idAsignatura as string))
            }

            await checkAsignaturasExisten(nuevoAlumno.asignaturas as ObjectId[]);

            const insertado = await collection.insertOne(nuevoAlumno);
            return{
                _id: insertado.insertedId.toString(),
                ...nuevoAlumno
            }


        },
        actualizarAlumno: async (_:unknown, args: {id: string, input: AlumnoTypePatch}) => {
            const collection = getAlumnosCollection();
            if(args.input.asignaturas){
                await checkAsignaturasExisten(args.input.asignaturas.map(id => new ObjectId(id as string))) 
            
            }
            const alumnoCambiado     = await collection.findOneAndUpdate(
                { _id: new ObjectId(args.id) },
                { $set: args.input.asignaturas ? {
                    ...args.input,
                    asignaturas: args.input.asignaturas.map(idecito => new ObjectId(idecito as string))
                } : args.input },
                { returnDocument: "after" }
            );
            return alumnoCambiado;


        },
        eliminarAlumno: async (_:unknown, args: {id: string}) => {
            const collection = getAlumnosCollection();
            const id = new ObjectId(args.id);
            const alumno = await collection.findOne({ _id: id });

            if (!alumno) {
                throw new Error("No existe un alumno con ese ID");
            }

            const asignaturasCollection = getAsignaturasCollection();
            const asignaturasIds = (alumno.asignaturas ?? []).flatMap((asignatura) => {
                if (asignatura instanceof ObjectId) return [asignatura];
                if (typeof asignatura === "string") return [new ObjectId(asignatura)];
                return asignatura._id ? [asignatura._id] : [];
            });
            const asignaturas = await asignaturasCollection.find({
                _id: { $in: asignaturasIds }
            }).toArray();

            const resultado = await collection.deleteOne({ _id: id });
            if (resultado.deletedCount === 0) {
                throw new Error("No se pudo eliminar el alumno");
            }

            await asignaturasCollection.updateMany(
                { alumnos: id },
                { $pull: { alumnos: id } }
            );

            return { ...alumno, asignaturas };
        },
        crearAsignatura: async (_:unknown, args: { input: AsignaturaType}) => {
            const collection = getAsignaturasCollection();

            const nuevaAsignatura: AsignaturaType = {
                ...args.input,
                alumnos: (args.input.alumnos ?? []).map(idAlumno => new ObjectId(idAlumno as string))
            }

            const insertado = await collection.insertOne(nuevaAsignatura);
            return await collection.findOne({
                _id: insertado.insertedId
            });
        },
        actualizarAsignatura: async (_:unknown, args: {id: string, input: AsignaturaTypePatch}) => {
                const collection = getAsignaturasCollection();
                return await collection.findOneAndUpdate(
                    { _id: new ObjectId(args.id) },
                    { $set: args.input },
                    { returnDocument: "after" }
                );
            
        },
        eliminarAsignatura: async (_:unknown, args: {id: string}) => {
           const collection = getAsignaturasCollection();
            const id = new ObjectId(args.id);
            const asignatura = await collection.findOneAndDelete({ _id: id });

            if (asignatura) {
                const alumnosCollection = getAlumnosCollection();

                const alumnos = await alumnosCollection.find().toArray();
                alumnos.forEach(async (alumno) => {
                    if(alumno.asignaturas.find((asignaturaId) => asignaturaId.toString() === id.toString())){ 
                        const nuevasAsignaturas = alumno.asignaturas.filter((asignaturaId)=>asignaturaId !== id)
                    
                    alumnosCollection.findOneAndUpdate(
                    {_id: alumno._id},
                    {$set: { asignaturas: nuevasAsignaturas as ObjectId[]  }},
                    {returnDocument: "after"})
                    }
                    
                }
                        
                )}
            return asignatura;
        },
        matricularAlumno: async (_:unknown, args: { alumnoId: string, asignaturaId: string}) => {
            const alumnoId = new ObjectId(args.alumnoId);
            const asignaturaId = new ObjectId(args.asignaturaId);

            await checkAlumnoExiste([alumnoId]);
            await checkAsignaturasExisten([asignaturaId]);

            const alumnosCollection = getAlumnosCollection();
            const asignaturasCollection = getAsignaturasCollection();

            await alumnosCollection.updateOne(
                { _id: alumnoId },
                { $addToSet: { asignaturas: asignaturaId } }
            );

            await asignaturasCollection.updateOne(
                { _id: asignaturaId },
                { $addToSet: { alumnos: alumnoId } }
            );

            return await alumnosCollection.findOne({ _id: alumnoId });
    },
    desmatricularAlumno: async (_:unknown, args: { alumnoId: string, asignaturaId: string}) => {
            const alumnoId = new ObjectId(args.alumnoId);
            const asignaturaId = new ObjectId(args.asignaturaId);

            await checkAlumnoExiste([alumnoId]);
            await checkAsignaturasExisten([asignaturaId]);

            const alumnosCollection = getAlumnosCollection();
            const asignaturasCollection = getAsignaturasCollection();

            await alumnosCollection.updateOne(
                { _id: alumnoId },
                { $pull: { asignaturas: asignaturaId } }
            );

            await asignaturasCollection.updateOne(
                { _id: asignaturaId },
                { $pull: { alumnos: alumnoId } }
            );
            return await alumnosCollection.findOne({ _id: alumnoId });
    },
    },
    AlumnoT: {
        asignaturas: async (parent: AlumnoType) => {
            if (!parent.asignaturas) {
                return [];
            }
            const collection = getAsignaturasCollection();
            const asignaturas = await collection.find({ _id: { $in: parent.asignaturas as ObjectId[] } }).toArray();
            return asignaturas;
        }
    },
    AsignaturaT: {
    alumnos: async (parent: AsignaturaType) => {
            if (!parent.alumnos) {
                return [];
            }
            const collection = getAlumnosCollection();
            const alumnos = await collection.find({ _id: { $in: parent.alumnos as ObjectId[] } }).toArray();
            return alumnos;
        }
    }
};