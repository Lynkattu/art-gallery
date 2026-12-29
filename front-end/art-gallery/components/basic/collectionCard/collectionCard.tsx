import "./collectionCard.css";
import type { ArtCollection } from "../../../models/artCollection";
import { RiDeleteBin6Line } from "react-icons/ri";
import { MdModeEditOutline } from "react-icons/md";

interface CollectionCardProps {
    collection: ArtCollection;
    setCollectionViewState: (state: string) => void;
    setSelectedCollection: (collection: ArtCollection | null) => void;
    deleteArtCollection: (collectionId: string) => void;
}

function CollectionCard({ collection, setCollectionViewState, setSelectedCollection, deleteArtCollection }: CollectionCardProps) {

     
    return (
        <div className="collection-card">
            <h4>{collection.name}</h4>
            <div className="icon-container" onClick={() => {}}>
                <MdModeEditOutline title="Edit Collection" className="edit-icon" onClick={() => {
                    setCollectionViewState("EDIT");
                    setSelectedCollection(collection);
                }} />
                <RiDeleteBin6Line title="Delete Collection" className="delete-icon" onClick={() => {
                    deleteArtCollection(collection.id);
                }} />
            </div>

        </div>
    );
}

export default CollectionCard;