import { useContext, useEffect, useState, type JSX } from 'react';
import { deleteArtCollection, fetchUserCollections, postArtCollection } from '../../../api/userAPI';
import './artCollections.css';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserContext } from '../../../contexts/userContext';
import type { ArtCollection } from '../../../models/artCollection';
import CollectionCard from '../../basic/collectionCard/collectionCard';



function ArtCollections() {
    const {user} = useContext(UserContext);

    const collectionViewStates: string[] = ["EDIT", "CREATE", "NONE"];
    
    const [getSelectedCollection, setGetSelectedCollection] = useState<ArtCollection | null>(null);
    const [getCollectionViewState, setGetCollectionViewState] = useState<string>(collectionViewStates[2]);

    const queryClient = useQueryClient();
    const { data: collections } = useQuery({
        queryKey: ['collections', user?.id],
        queryFn: async () => {
            if (!user?.id) return [];
            const result = await fetchUserCollections(user?.id);
            return result;
        },
        enabled: !!user?.id,
    });

    // handles creating new collection
    const newCollection = useMutation({
        mutationKey: ['collections'],
        mutationFn: (newCollectionData: { name: string; isPublic: boolean }) => 
            postArtCollection(user?.id, newCollectionData.name, newCollectionData.isPublic),

            onSuccess: () => {
                queryClient.invalidateQueries({
                    queryKey: ['collections', user?.id],
                })
            },

            onError: (error: any) => {
                console.log('POST error:', error.response?.data);
                console.log('Status:', error.response?.status);
            },
    });

    const deleteCollection = useMutation({
        mutationKey: ['collections'],
        mutationFn: (collectionId: string) => 
            deleteArtCollection(user?.id, collectionId),
            onSuccess: () => {
                queryClient.invalidateQueries({
                    queryKey: ['collections', user?.id],
                })
            },

            onError: (error: any) => {
                console.log('DELETE error:', error.response?.data);
                console.log('Status:', error.response?.status);
            },
    });

    const [formData, setFormData] = useState({
        collectionName: "",
        isPublic: false,
    });

    // Handle input changes for all fields
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Handle form submission for creating or editing a collection
    const handleSaveCollection = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (getCollectionViewState === collectionViewStates[0]) {
            setGetCollectionViewState(collectionViewStates[2]);
        }
        else if (getCollectionViewState === collectionViewStates[1]) {
            // Handle create collection logic
            const collectionName = formData.collectionName;
            newCollection.mutate({ name: collectionName, isPublic: formData.isPublic });
            setGetCollectionViewState(collectionViewStates[2]);
        }
        
    }

    useEffect(() => {
        if (getCollectionViewState === collectionViewStates[2]) {
            setGetSelectedCollection(null);
        }
        if (getCollectionViewState === collectionViewStates[0] && getSelectedCollection) {
            setFormData({
                collectionName: getSelectedCollection.name,
                isPublic: getSelectedCollection.isPublic,
            });
        }
        if (getCollectionViewState === collectionViewStates[1]) {
            setFormData({
                collectionName: "",
                isPublic: false,
            });
        }
    }, [getCollectionViewState, getSelectedCollection]);

    const editCollection: JSX.Element = (
        <div className='collection-view-state'>
            <h3>{getCollectionViewState === collectionViewStates[0] ? "Edit Collection" : "Create Collection"}</h3>
            <form onSubmit={handleSaveCollection}>
                <input 
                    type="text" 
                    placeholder="Collection Name" 
                    name="collectionName"
                    value={formData.collectionName ?? ''}
                    onChange={handleChange}
                />

                <label>
                    Public
                    <input type="checkbox" name="isPublic" checked={formData.isPublic} onChange={handleChange} />
                </label>

                <button type="button" onClick={() => setGetCollectionViewState(collectionViewStates[2])}>
                    Cancel
                </button>

                <button type="submit">Save</button>
            </form>
        </div>
    )


    return <div className='art-collections'>
        <h3>Collections</h3>
        <div className='art-collections-separator'>
            <div className='collections-list'>
                <ul>
                    <li>
                        <button onClick={() => setGetCollectionViewState(collectionViewStates[1])}>
                            new collection
                        </button>
                    </li>
                    {collections?.map((collection: ArtCollection) => (
                        <li key={collection.id}>
                            <CollectionCard
                                collection={collection} 
                                setCollectionViewState={setGetCollectionViewState}
                                setSelectedCollection={setGetSelectedCollection}
                                deleteArtCollection={(collectionId: string) => deleteCollection.mutate(collectionId)}
                            />
                        </li>
                    ))}
                </ul>
            </div>

            {getCollectionViewState === "NONE" && null}
            {getCollectionViewState === "EDIT" && editCollection}
            {getCollectionViewState === "CREATE" && editCollection}
            
        </div>
    </div>;
}

export default ArtCollections;