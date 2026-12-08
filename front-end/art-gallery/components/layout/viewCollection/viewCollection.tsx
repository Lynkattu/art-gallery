import { useContext } from 'react';
import { fetchUserCollections, postArtCollection } from '../../../api/userAPI';
import './viewCollection.css';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserContext } from '../../../contexts/userContext';
import type { ArtCollection } from '../../../models/artCollection';
import CollectionCard from '../../basic/collectionCard/collectionCard';


function ViewCollection() {
    const {user} = useContext(UserContext);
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

    return <div className='view-collection'>
        <h3>Collections</h3>
        <button onClick={() => newCollection.mutate({ name: "New Collection", isPublic: false })}>
            new collection
        </button>
        <ul>
            {collections?.map((collection: ArtCollection) => (
                <li key={collection.id}>
                    <CollectionCard collection={collection} />
                </li>
            ))}
        </ul>
    </div>;
}

export default ViewCollection;