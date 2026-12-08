import './myArt.css';
import { type JSX, useState } from 'react';

import type { UserProfile } from '../../../models/userProfile.ts';
import {deleteArt, fetchArtByUser, updateArt} from '../../../api/artAPI.ts';
import type { ArtPath } from '../../../models/artPathModel.ts';
import type { Art } from '../../../models/artModel.ts';
import { toast, ToastContainer } from 'react-toastify';
import TagcardCollection from '../tagcardCollection/TagcardCollection.tsx';
import TagInput from '../../basic/tagInput/tagInput.tsx';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';


type props = {
    user: UserProfile | null
}

function MyArt({ user }: props) {

    const queryClient = useQueryClient();
    const {data: userArts, isLoading} = useQuery({
        queryKey: ['userArt', user?.id], 
        queryFn: async () => {
            if (!user?.id) return [];
            const arts = await fetchArtByUser(user.id);
            return arts ? arts : [];
        },
        enabled: !!user, // only run the query if user is not null
    });


    const deleteArtMutation = useMutation({
        mutationFn: (artId: string) => deleteArt(artId),

        onSuccess: () => {
            setSelectedArt(null);

            queryClient.invalidateQueries({
                queryKey: ['userArt', user?.id],
            });

            toast.success("Art deleted successfully", {
                position: 'bottom-center',
                autoClose: 3000,
            });
        },

        onError: (error) => {
            toast.error(`Art deletion failed: ${error}`, {
                position: 'bottom-center',
            });
        },
    });


    const updateArtMutation = useMutation({
        mutationFn: (updatedArt: Art) => updateArt(updatedArt),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['userArt', user?.id],
            });
            toast.success("Art updated successfully", {
                position: 'bottom-center',
                autoClose: 3000,
            });
        },

        onError: (error) => {
            toast.error(`Art update failed: ${error}`, {
                position: 'bottom-center',
            });
        },
    });

    const [selectedArt, setSelectedArt] = useState<ArtPath | null>(null);

    const [formData, setFormData] = useState<Art>({
        id: null,
        title: "",
        description: "",
        user_id: user ? user.id : "",
        file: null,
        tags: []
    });

    const handleSelection = (art: ArtPath) => {
        setFormData({
            id: art.id,
            title: art.title ? art.title : "",
            description: art.description ? art.description : "",
            user_id: user ? user.id : "",
            file: null,
            tags: art.tags ? art.tags : []
        })
        console.log(formData);
        setSelectedArt(art);
    }

    // handle input changes for all fields
    const handleChange = (e: { target: { name: any; value: any; }; }) => {
        setFormData({
        ...formData,
        [e.target.name]: e.target.value,
        });
    };


    const handleDeleteArt = (artId: string | null | undefined) => {
        if (artId) {
            deleteArtMutation.mutate(artId);
        }
    };

    const handleSubmitChange = async (e: { preventDefault: () => void; }) => {
        e.preventDefault(); // prevents page navigation
        if (formData.title == selectedArt?.title && formData.description == selectedArt.description && selectedArt.tags == formData.tags) {
            toast.warning('Changes must be made in order to submit changes.', {
                position: 'bottom-center',
                autoClose: 3000,
            });
            return;
        }
        updateArtMutation.mutate(formData);
    };


    const artEdit: JSX.Element = (
        <div className="modify-art">
            <form action="">
                <img src={selectedArt?.imageUrl} alt={"Selected image"} />
                <input type="text" name='title' placeholder='Title' value={formData.title} onChange={handleChange} />
                <textarea maxLength={255} name='description' value={formData.description} placeholder='Description' onChange={handleChange}></textarea>

                <TagcardCollection tags={formData.tags ? formData.tags : []} setFormData={setFormData}/>
                <TagInput setFormData={setFormData} formData={formData} />
                <div className='form-buttons'>
                    <button type="submit" onClick={handleSubmitChange}>Submit Change</button>
                    <button type="button" onClick={() => handleDeleteArt(selectedArt?.id)}>Delete Art</button>
                </div>
            </form>
        </div>
    );

    const artEmpty: JSX.Element = (
        <div className='modify-art'></div>
    );

    return <div className="my-art">
        <div className="my-art-collection">
            {isLoading && <p>Loading...</p>}
            
            <ul>
                {userArts?.map((art, idx) => (
                    <li key={idx} onClick={() => handleSelection(art)}>
                        <p>{art.title}</p>
                        <img src={art.imageUrl} alt={`user image ${idx}`} />
                    </li>
                ))}
            </ul>
        </div>
        {selectedArt ? artEdit : artEmpty}
        <ToastContainer />
    </div>
}

export default MyArt;