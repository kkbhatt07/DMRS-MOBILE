import CapturedInfoScreen from "../screens/FarmerScreen/CapturedInfoScreen";// Shared state for farmer/farm photos & form values
import React, { createContext, useContext, useEffect, useState } from "react";

const PhotosCtx = createContext(null);

export function PhotosProvider({ children }) {
  const [farmerAvailable, setFarmerAvailable] = useState(null);
  const [farmerPhotos, setFarmerPhotos] = useState([]);
  const [farmPhotos, setFarmPhotos] = useState([]);
  const [farmForm, setFarmForm] = useState({
    crop: null,
    extremity: null,
    support: null,
    survey: null,
  });

  // Reload helpers (match your top-right reload behavior)
  const resetFarmer = () => {
    setFarmerAvailable(null);
    setFarmerPhotos([]);
  };
  const resetFarm = () => {
    setFarmPhotos([]);
    setFarmForm({ crop: null, extremity: null, support: null, survey: null });
  };
  const resetAll = () => {
    resetFarmer();
    resetFarm();
  };

  const value = {
    farmerAvailable, setFarmerAvailable,
    farmerPhotos, setFarmerPhotos,
    farmPhotos, setFarmPhotos,
    farmForm, setFarmForm,
    resetFarmer, resetFarm, resetAll,
  };

  useEffect(() => {
    console.log(farmerPhotos, farmPhotos);
    
  }, [farmerPhotos,farmerPhotos,setFarmerPhotos,setFarmPhotos]); // you can load/save from async storage here

  return <PhotosCtx.Provider value={value}>{children}</PhotosCtx.Provider>;
}

export function usePhotos() {
  const ctx = useContext(PhotosCtx);
  if (!ctx) throw new Error("usePhotos must be used within <PhotosProvider>");
  return ctx;
}
