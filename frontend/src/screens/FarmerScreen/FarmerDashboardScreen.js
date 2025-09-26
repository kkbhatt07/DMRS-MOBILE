// FarmerDashboardScreen.js
import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import BottomBar from '../../components/BottomBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const BG = '#0E0A3A';
const TXT = '#121212';
const MUTED = '#6B6B6B';
const CARD = '#F6F7FB';

export default function FarmerDashboardScreen({ navigation }) {
  const [userName, setUserName] = useState('Farmer');
  const [time, setTime] = useState(new Date());

  const loadUserFromStorage = async () => {
    try {
      const raw = await AsyncStorage.getItem('user');
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch (e) {
      console.log('loadUserFromStorage error:', e);
      return null;
    }
  };

  const fetchUser = async () => {
    try {
      const user = await loadUserFromStorage();
      if (!user) {
        setUserName('Farmer');
        return;
      }
      const nameOrId =
        user?.name ||
        user?.farmer_name ||
        user?.farmerId ||
        user?.farmer_id ||
        user?.userName ||
        user?.username ||
        user?.mobile_no ||
        user?.id ||
        user?._id ||
        'Farmer';

      setUserName(typeof nameOrId === 'string' ? nameOrId : String(nameOrId));
    } catch (e) {
      console.log('fetchUser error:', e?.message ?? e);
      setUserName('Farmer');
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchUser();
    }, [])
  );

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hhmm = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const hhmmss = time.toLocaleTimeString([], { hour12: false });

  const go = (name) => () => navigation.navigate(name);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greet}>Good Day</Text>
            <Text style={styles.user}>{userName}</Text>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.clock}>{hhmm}</Text>
            <TouchableOpacity style={styles.notifyBtn} onPress={() => navigation.navigate('Notifications')}>
              <Ionicons name="notifications-outline" size={22} color={TXT} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Banner: water level info + advisory CTA */}
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>WATER LEVEL</Text>
            <Text style={styles.bannerSub}>near your area — keep watch during Kharif</Text>

            <TouchableOpacity style={styles.bannerCta} onPress={go('Emergency')} activeOpacity={0.9}>
              <Text style={styles.bannerCtaText}>Check Now</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.advisoryBtn}
              onPress={go('FarmerAdvisoryScreen')}
              activeOpacity={0.92}
            >
              <MaterialCommunityIcons name="book-open-page-variant" size={16} color={BG} />
              <Text style={styles.advisoryBtnText}>Advisory by Government</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bannerArt} />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionCard} onPress={go('ReportAnIncident')}>
            <MaterialCommunityIcons name="alert-circle-outline" size={28} color={BG} />
            <Text style={styles.actionLabel}>Report</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={go('FarmInfo')}>
            <MaterialCommunityIcons name="chart-line" size={28} color={BG} />
            <Text style={styles.actionLabel}>Stats</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={go('Marketplace')}>
            <MaterialCommunityIcons name="cart-outline" size={28} color={BG} />
            <Text style={styles.actionLabel}>Market</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard} onPress={go('Support')}>
            <MaterialCommunityIcons name="account-check-outline" size={28} color={BG} />
            <Text style={styles.actionLabel}>Support</Text>
          </TouchableOpacity>
        </View>

        {/* Related / Weather + Time tiles */}
        <Text style={styles.sectionTitle}>Related</Text>
        <View style={styles.twoCol}>
          <View style={styles.leftCol}>
            <TouchableOpacity style={styles.largeTile} onPress={go('WeatherDetails')}>
              <MaterialCommunityIcons name="weather-lightning-rainy" size={38} color={BG} />
              <Text style={styles.largeTitle}>THUNDERSTORM</Text>
              <Text style={styles.largeSubtitle}>Weather Advisory</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.rightCol}>
            <TouchableOpacity style={styles.smallTile} onPress={() => {}}>
              <Text style={styles.bigTime}>{hhmmss}</Text>
              <Text style={styles.smallCaption}>TIME</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallTile} onPress={go('FloodStats')}>
              <MaterialCommunityIcons name="flood" size={24} color={BG} />
              <Text style={styles.smallCaption}>FLOOD STATISTICS</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      <BottomBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF' },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greet: { fontSize: 16, color: MUTED, fontWeight: '700' },
  user: { fontSize: 28, fontWeight: '900', color: TXT },
  headerRight: { alignItems: 'flex-end' },
  clock: { fontSize: 16, fontWeight: '700', color: TXT },
  notifyBtn: { marginTop: 8, backgroundColor: '#F6F7FB', padding: 8, borderRadius: 10 },

  banner: {
    marginTop: 18,
    backgroundColor: BG,
    borderRadius: 14,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bannerTitle: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  bannerSub: { color: '#EDEBFF', marginTop: 6 },
  bannerCta: { marginTop: 12, backgroundColor: '#33C2FF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  bannerCtaText: { color: '#FFF', fontWeight: '800' },
  bannerArt: { width: 110, height: 110, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.12)' },
  advisoryBtn: { marginTop: 10, flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: '#FFF', alignSelf: 'flex-start', borderRadius: 8 },
  advisoryBtnText: { marginLeft: 8, fontWeight: '800', color: BG },

  sectionTitle: { marginTop: 22, fontSize: 18, fontWeight: '800', color: TXT },
  actionsRow: { flexDirection: 'row', marginTop: 12, justifyContent: 'space-between' },
  actionCard: { flex: 1, marginRight: 10, backgroundColor: CARD, borderRadius: 12, padding: 12, alignItems: 'center' },
  actionLabel: { marginTop: 8, fontWeight: '800', color: BG },

  twoCol: { flexDirection: 'row', marginTop: 14 },
  leftCol: { flex: 1, marginRight: 12 },
  rightCol: { width: '40%', justifyContent: 'space-between' },
  largeTile: { backgroundColor: '#5E9AA8', borderRadius: 12, padding: 16, height: 200, justifyContent: 'flex-end' },
  largeTitle: { color: BG, fontSize: 18, fontWeight: '900' },
  largeSubtitle: { color: BG, fontWeight: '700', marginTop: 4 },
  smallTile: { backgroundColor: '#F7F8FB', borderRadius: 12, padding: 12, height: 96, alignItems: 'center', justifyContent: 'center' },
  bigTime: { fontSize: 20, fontWeight: '900', color: BG },
  smallCaption: { marginTop: 6, fontSize: 12, fontWeight: '700', color: '#2F1F48' },
});
