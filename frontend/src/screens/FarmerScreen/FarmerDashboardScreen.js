// FarmerDashboardScreen.js
import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BottomBar from '../../components/BottomBar';

const PRIMARY = '#0E6B6B';
const BG = '#F7FBFB';
const CARD = '#FFFFFF';
const MUTED = '#6B6B6B';

export default function FarmerDashboardScreen({ navigation }) {
  const [userName, setUserName] = useState(null);
  const [loading, setLoading] = useState(true);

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
    setLoading(true);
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
    } finally {
      setLoading(false);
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

  const goAdvisory = () => navigation.navigate('FarmerAdvisoryScreen');

  // compute initials for avatar
  const initials = (name = '') => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return 'F';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.topCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(userName ?? 'F')}</Text>
          </View>

          <View style={styles.nameBlock}>
            {loading ? (
              <ActivityIndicator size="small" color={PRIMARY} />
            ) : (
              <>
                <Text style={styles.greeting}>Good day,</Text>
                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.name}>
                  {userName ?? 'Farmer'}
                </Text>
              </>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={styles.advisoryCard}
          onPress={goAdvisory}
          activeOpacity={0.9}
        >
          <View style={styles.advisoryLeft}>
            <MaterialCommunityIcons name="book-open-page-variant" size={28} color={PRIMARY} />
          </View>

          <View style={styles.advisoryBody}>
            <Text style={styles.advisoryTitle}>Government Advisory</Text>
            <Text style={styles.advisorySub}>
              Latest weather & crop advisories tailored for your area. Tap to read.
            </Text>
          </View>

          <View style={styles.advisoryCta}>
            <Text style={styles.ctaText}>Open</Text>
          </View>
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

      </View>

      <BottomBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  container: {
    padding: 20,
    paddingTop: 28,
    flex: 1,
  },

  // top card with avatar + name
  topCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD,
    padding: 16,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 22,
  },
  nameBlock: {
    flex: 1,
  },
  greeting: {
    color: MUTED,
    fontSize: 14,
    fontWeight: '700',
  },
  name: {
    marginTop: 4,
    fontSize: 24,
    fontWeight: '900',
    color: '#0F1724',
  },

  // advisory card
  advisoryCard: {
    marginTop: 18,
    backgroundColor: '#FEFFFF',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  advisoryLeft: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#E6FFFD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  advisoryBody: {
    flex: 1,
  },
  advisoryTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#072D2D',
  },
  advisorySub: {
    marginTop: 4,
    fontSize: 13,
    color: MUTED,
    fontWeight: '700',
  },
  advisoryCta: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: PRIMARY,
  },
  ctaText: {
    color: '#fff',
    fontWeight: '900',
  },
});
