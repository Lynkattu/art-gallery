import './PersonalArt.css';
import { useEffect, useState } from 'react';
import { useContext } from 'react';
import { UserContext } from '../contexts/userContext.tsx';
import { useSearchParams } from 'react-router';

import Topbar from '../components/layout/topbar/topbar.tsx';
import PersonalArtSideNav from '../components/layout/personalArtSideNav/personalArtSideNav.tsx';
import AddNewArt from '../components/layout/addNewArt/addNewArt.tsx';
import ViewArtCollection from '../components/layout/viewArtCollection/viewArtCollection.tsx';
import MyArt from '../components/layout/myArt/myArt.tsx'



const viewState = {
    VIEW_COLLECTION: 'view-collection',
    ADD_NEW_ART: 'add-new-art',
    MY_ART: 'my-art'
};

function PersonalArt() {
    const { user } = useContext(UserContext);
    const [ selected, setSelected] = useState<(typeof viewState)[keyof typeof viewState]>(viewState.VIEW_COLLECTION);
    const [searchParams, setSearchParams] = useSearchParams();

    const viewParam = searchParams.get('view');
    const collectionIdParam = searchParams.get('collectionId');


    useEffect(() => {
      if (collectionIdParam && selected === viewState.VIEW_COLLECTION) {
        setSearchParams({
          view: viewState.VIEW_COLLECTION,
          collectionId: collectionIdParam,
        });
      } else {
        setSearchParams({
          view: selected,
        });
      }
    }, [selected, collectionIdParam]);

    useEffect(() => {
      setSelected(viewParam || viewState.VIEW_COLLECTION);
    }, []);

  return (
    <div className="personal-art-page">
      
      <Topbar/>

      <div className="personal-art-page-sidebar">
        <PersonalArtSideNav setSelected={setSelected} />
      </div>

      <div className="personal-art-page-content">
        {selected == viewState.VIEW_COLLECTION ? <ViewArtCollection /> : ""}
        {selected == viewState.ADD_NEW_ART ? <AddNewArt /> : ""}
        {selected == viewState.MY_ART ? <MyArt user={user}/> : ""}
      </div>

    </div>
  );
}

export default PersonalArt;