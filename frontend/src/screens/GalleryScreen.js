// src/screens/GalleryScreen.js
import React from "react";
import { SafeAreaView, View, Text, Image, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import { usePhotos } from "../state/PhotosContext";

export default function GalleryScreen({ navigation, route }) {
  const { type = "farmer" } = route.params || {};
  const { farmerPhotos, farmPhotos } = usePhotos();
  const data = type === "farmer" ? farmerPhotos : farmPhotos;

  return (
    <SafeAreaView style={{ flex:1, backgroundColor:"#fff" }}>
      <View style={s.top}>
        <TouchableOpacity style={s.topBtn} onPress={() => navigation.goBack()}><Text>←</Text></TouchableOpacity>
        <Text style={s.title}>Captured via AgriStack</Text>
        <View style={s.topBtn}/>
      </View>

      {data.length === 0 ? (
        <View style={s.empty}><Text style={{ color:"#6B7280" }}>No photos yet.</Text></View>
      ) : (
        <FlatList
          contentContainerStyle={{ padding:16 }}
          numColumns={2}
          columnWrapperStyle={{ gap:12 }}
          data={data}
          keyExtractor={(i)=>String(i.id)}
          renderItem={({item}) => (
            <Image source={{ uri:item.uri }} style={s.card} />
          )}
        />
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  top:{ paddingHorizontal:16, paddingTop:6, flexDirection:"row", alignItems:"center", justifyContent:"space-between" },
  topBtn:{ width:36, height:36, borderRadius:10, backgroundColor:"#fff", alignItems:"center", justifyContent:"center",
    elevation:2, shadowColor:"#000", shadowOpacity:0.08, shadowOffset:{width:0,height:4}, shadowRadius:6 },
  title:{ fontSize:16, fontWeight:"800", color:"#111" },
  empty:{ flex:1, alignItems:"center", justifyContent:"center" },
  card:{ width:"48%", aspectRatio:1, borderRadius:12, marginBottom:12 },
});
