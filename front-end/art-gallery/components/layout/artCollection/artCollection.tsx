import './artCollection.css';

function ArtCollection({ collectionId }: { collectionId: string }) {
    return (
        <div className="art-collection">
            <h2>Art Collection: {collectionId}</h2>
            {/* Render the art collection details here */}
        </div>
    );
}

export default ArtCollection;