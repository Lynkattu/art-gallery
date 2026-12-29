import "./viewArtCollection.css";
import { useSearchParams } from "react-router-dom";

import ArtCollections from "../artCollections/artCollections.tsx";
import ArtCollection from "../artCollection/artCollection.tsx";
import { useEffect } from "react";

function ViewArtCollection() {

    const [searchParams, setSearchParams] = useSearchParams();

    const collectionIdParam = searchParams.get('collectionId');

    useEffect(() => {
        setSearchParams({
            collectionId: collectionIdParam || "",
        });
    }, [collectionIdParam]);

    return (
        <div className="view-art-collection">
            {collectionIdParam != null && (
                <ArtCollection collectionId={collectionIdParam} />
            )}
            {collectionIdParam == null && <ArtCollections />}
        </div>
    );
}

export default ViewArtCollection;