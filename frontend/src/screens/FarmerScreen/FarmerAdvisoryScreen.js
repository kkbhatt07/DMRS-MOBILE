import React from 'react';
import { SafeAreaView, View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

export default function FarmerAdvisoryScreen({ navigation }) {
  const disasters = [
    { key: 'flood', title: 'Flood', icon: 'waves', color: '#5E9AA8' },
    { key: 'drought', title: 'Drought', icon: 'water-off', color: '#E7B85A' },
    // { key: 'cyclone', title: 'Cyclone', icon: 'weather-windy', color: '#7EC8E3' },
    { key: 'hail', title: 'Hailstorm', icon: 'weather-hail', color: '#B8D8F9' },
    { key: 'earthquake', title: 'Earthquake', icon: 'glass-fragile', color: '#FFB86B' },
    // { key: 'pest', title: 'Pest Outbreak', icon: 'bug', color: '#C8B8EA' },
    // { key: 'cold', title: 'Cold Snap', icon: 'snowflake-thermometer', color: '#D6EAF8' },
  ];

  const stages = ['Sowing', 'Seeding', 'Fertilizing', 'Irrigating', 'Harvesting'];

  const renderAdvice = (disasterKey) => {
    const base = {
      Sowing: ['Delay sowing if heavy rains forecast.', 'Use raised beds for waterlogging-prone land.'],
      Seeding: ['Ensure quality seed; treat for seed-borne diseases.', 'Avoid sowing in saturated soil.'],
      Fertilizing: ['Apply fertilizers after drying period; split doses.', 'Avoid urea top-dressing before rainfall.'],
      Irrigating: ['Reduce irrigation frequency if rainfall expected.', 'Monitor soil moisture; do not overwater.'],
      Harvesting: ['Harvest early-mature crop if flood risk high.', 'Use proper storage to avoid moisture damage.'],
    };

    const extras = {
      flood: ['Move machinery and seed to higher ground.', 'Preserve seed viability in closed, dry containers.'],
      drought: ['Mulch to retain moisture.', 'Prioritize irrigation for young plants.'],
      cyclone: ['Secure loose materials and prune weak branches.', 'Avoid standing under damaged trees.'],
      hail: ['Use protective covers where possible.', 'Assess crop damage before costly interventions.'],
      earthquake: ['Mulch and shade young seedlings.', 'Irrigate during cooler hours.'],
      pest: ['Regular scouting; use pheromone traps.', 'Follow IPM and govt-recommended pesticide lists.'],
      cold: ['Protect seedlings with covers or temporary mulch.', 'Delay transplanting if frost likely.'],
    };

    return { base, extra: extras[disasterKey] || [] };
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={20} color="#111" />
          </TouchableOpacity>
          <Text style={styles.title}>Advisory Kharif Season</Text>
        </View>

        <Text style={styles.lead}>Common disasters — stage-wise SOPs to protect your crop and income.</Text>

        {disasters.map((d) => {
          const advice = renderAdvice(d.key);
          return (
            <View key={d.key} style={styles.disasterCard}>
              <View style={[styles.disasterHead, { backgroundColor: d.color }]}> 
                <MaterialCommunityIcons name={d.icon} size={22} color={'#062033'} />
                <Text style={styles.disasterTitle}>{d.title}</Text>
              </View>

              <View style={styles.stageWrap}>
                {stages.map((s) => (
                  <View key={s} style={styles.stageRow}>
                    <Text style={styles.stageName}>{s}</Text>
                    <View style={styles.bullets}>
                      {(advice.base[s] || []).map((tip, i) => (
                        <Text key={i} style={styles.tip}>• {tip}</Text>
                      ))}
                      {advice.extra.slice(0, 2).map((ex, i) => (
                        <Text key={`ex-${i}`} style={styles.tip}>• {ex}</Text>
                      ))}
                    </View>
                  </View>
                ))}
              </View>

              {/* <TouchableOpacity style={styles.moreBtn} onPress={() => navigation.navigate('DisasterDetail', { type: d.key })}> */}
                {/* <Text style={styles.moreBtnText}>Read full SOP</Text> */}
              {/* </TouchableOpacity> */}
            </View>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  container: { padding: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  backBtn: { padding: 6, marginRight: 12, backgroundColor: '#F6F7FB', borderRadius: 10 },
  title: { fontSize: 18, fontWeight: '900', color: '#062033' },
  lead: { marginTop: 6, color: '#4A5568', marginBottom: 14 },

  disasterCard: { marginBottom: 14, borderRadius: 12, backgroundColor: '#FBFBFD', padding: 12, borderWidth: 1, borderColor: '#F0F2F7' },
  disasterHead: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 8, marginBottom: 10 },
  disasterTitle: { marginLeft: 10, fontWeight: '900', color: '#062033' },

  stageWrap: { paddingLeft: 6 },
  stageRow: { marginBottom: 8 },
  stageName: { fontWeight: '800', color: '#111', marginBottom: 6 },
  bullets: { paddingLeft: 6 },
  tip: { color: '#374151', fontSize: 13, marginBottom: 4 },

  moreBtn: { marginTop: 8, alignSelf: 'flex-end', backgroundColor: '#062033', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  moreBtnText: { color: '#FFF', fontWeight: '800' },
});
