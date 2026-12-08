import "./collectionCard.css";
import type { ArtCollection } from "../../../models/artCollection";
import { RiDeleteBin6Line } from "react-icons/ri";
import { MdModeEditOutline } from "react-icons/md";

interface CollectionCardProps {
    collection: ArtCollection;
}

function CollectionCard({ collection }: CollectionCardProps) {
    return (
        <div className="collection-card">
            <h4>{collection.name}</h4>
            <div className="icon-container">
                <MdModeEditOutline title="Edit Collection" className="edit-icon" onClick={() => {}} />
                <RiDeleteBin6Line title="Delete Collection" className="delete-icon" onClick={() => {}} />
            </div>

        </div>
    );
}

export default CollectionCard;