import type { ArtPath } from "./artPathModel";

export interface ArtCollection {
    id: string;
    name: string;
    description: string;
    isPublic: boolean;
    userId: string;
    artworks?: ArtPath[]; // optional property for artworks in the collection
    createdAt: Date;
    updatedAt: Date;
}