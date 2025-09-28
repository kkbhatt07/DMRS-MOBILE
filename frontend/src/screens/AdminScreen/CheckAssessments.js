import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList, Modal, ScrollView } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';

// ClaimList for React Native
// - Mirrors the web ClaimList.jsx behavior and endpoints
// - Prefers top-level moved collections for approved/rejected, falls back to /claims/*
// - Normalizes multiple backend shapes
// - Navigates to 'AdminClaimInfo' screen with { claimId, ticketId, raw }

const BASE = 'http://10.128.115.253:8000/api/v1';
const CLAIMS_URL = `${BASE}/claims`;
const APPROVED_CANDIDATES = [
  `${BASE}/approvedclaims`,
  `${CLAIMS_URL}/approvedclaims`,
  `${CLAIMS_URL}/approved`,
];
const REJECTED_CANDIDATES = [
  `${BASE}/rejectedclaims`,
  `${CLAIMS_URL}/rejectedclaims`,
  `${CLAIMS_URL}/rejected`,
];

export default function ClaimListScreen() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all | pending | approved | rejected
  const [silentRefresh, setSilentRefresh] = useState(false);
  const [rawModalItem, setRawModalItem] = useState(null);

  const navigation = useNavigation();
  const isFocused = useIsFocused();

  const fetchJson = useCallback(async (url) => {
    const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} ${res.statusText}${txt ? ` - ${txt}` : ''}`);
    }
    return res.json();
  }, []);

  const tryCandidates = useCallback(
    async (candidates = []) => {
      let lastError = null;
      for (const url of candidates) {
        try {
          const data = await fetchJson(url);
          return { data, url };
        } catch (e) {
          lastError = e;
          console.warn(`fetch failed for ${url}:`, e.message || e);
        }
      }
      throw lastError || new Error('All candidate endpoints failed');
    },
    [fetchJson]
  );

  const normalizeList = (raw) => {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.results)) return raw.results;
    if (Array.isArray(raw.claims)) return raw.claims;
    if (Array.isArray(raw.data)) return raw.data;
    if (raw.claim && typeof raw.claim === 'object') return [raw.claim];
    for (const k of Object.keys(raw)) {
      if (Array.isArray(raw[k])) return raw[k];
    }
    return [];
  };

  const loadClaims = useCallback(
    async (opts = { silent: false }) => {
      if (!opts.silent) {
        setLoading(true);
        setError(null);
      } else {
        setSilentRefresh(true);
      }

      try {
        let result;
        if (filter === 'approved') {
          result = await tryCandidates(APPROVED_CANDIDATES);
        } else if (filter === 'rejected') {
          result = await tryCandidates(REJECTED_CANDIDATES);
        } else {
          result = { data: await fetchJson(CLAIMS_URL), url: CLAIMS_URL };
        }

        const normalized = normalizeList(result.data);
        let arr = Array.isArray(normalized) ? normalized : [];

        if (filter === 'pending') {
          arr = arr.filter((c) => String(c?.status ?? '').toLowerCase() === 'pending');
        }

        arr.sort((a, b) => {
          const aDate = a?.action_at ?? a?.created_at ?? a?.createdAt ?? a?.date ?? 0;
          const bDate = b?.action_at ?? b?.created_at ?? b?.createdAt ?? b?.date ?? 0;
          const da = new Date(aDate).getTime() || 0;
          const db = new Date(bDate).getTime() || 0;
          return db - da;
        });

        setClaims(arr);
      } catch (err) {
        console.error('Error fetching claims:', err);
        setError(err.message || 'Failed to fetch claims');
        setClaims([]);
      } finally {
        setLoading(false);
        setSilentRefresh(false);
      }
    },
    [filter, fetchJson, tryCandidates]
  );

  useEffect(() => {
    loadClaims();
  }, [filter, loadClaims]);

  // silent refresh when screen becomes focused
  useEffect(() => {
    if (isFocused) {
      loadClaims({ silent: true });
    }
  }, [isFocused, loadClaims]);

  function openClaim(item) {
    const claimId = item?._id ?? item?.id ?? item?.claimId ?? null;
    const ticketId = item?.ticket_id ?? item?.ticketId ?? null;
    navigation.navigate('AdminClaimInfo', { claimId, ticketId, raw: item });
  }

  function renderBadge(status) {
    const s = (String(status ?? '') || '').toLowerCase();
    const mapping = {
      pending: { bg: '#fffbeb', color: '#92400e', text: 'Pending' },
      approved: { bg: '#ecfdf5', color: '#065f46', text: 'Approved' },
      rejected: { bg: '#fff1f2', color: '#9f1239', text: 'Rejected' },
    };
    const info = mapping[s] ?? { bg: '#f3f4f6', color: '#374151', text: status ?? '—' };
    return (
      <View style={[styles.badge, { backgroundColor: info.bg }]}> 
        <Text style={[styles.badgeText, { color: info.color }]}>{info.text}</Text>
      </View>
    );
  }

  function renderItem({ item, index }) {
    const id = item?._id ?? item?.id ?? item?.claimId ?? `tmp-${index}`;
    const claimant = item?.claimantName ?? item?.farmerName ?? item?.name ?? item?.claimant_name ?? 'Unknown';
    const status = String(item?.status ?? item?.currentStatus ?? '—');
    const created = item?.created_at ?? item?.createdAt ?? item?.date ?? null;

    return (
      <View style={styles.card}>
        <View style={styles.cardLeft} />
        <View style={{ flex: 1 }}>
          <View style={styles.cardTop}>
            <View>
              <Text style={styles.claimId}>#{id}</Text>
              <Text style={styles.claimant}>{claimant}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              {renderBadge(status)}
              <Text style={styles.metaSmall}>{formatDate(created)}</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => openClaim(item)}>
              <Text style={styles.primaryBtnText}>Claim Information</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.ghostBtn} onPress={() => setRawModalItem(item)}>
              <Text>View Raw</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Claims</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.filterRow}>
        <Picker
          selectedValue={filter}
          onValueChange={(val) => setFilter(val)}
          enabled={!silentRefresh}
          style={styles.picker}
        >
          <Picker.Item label="All" value="all" />
          <Picker.Item label="Pending" value="pending" />
          <Picker.Item label="Approved" value="approved" />
          <Picker.Item label="Rejected" value="rejected" />
        </Picker>

        <TouchableOpacity style={styles.refreshBtn} onPress={() => loadClaims()} disabled={silentRefresh}>
          <Text style={{ color: '#fff' }}>{silentRefresh ? 'Refreshing…' : 'Refresh'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.container}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" />
            <Text style={{ marginTop: 12 }}>Loading claims…</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <View style={styles.errorBox}><Text style={{ color: '#8a1f1f' }}>Error: {error}</Text></View>
            <TouchableOpacity onPress={() => loadClaims()} style={styles.retryBtn}><Text style={{ color: '#fff' }}>Retry</Text></TouchableOpacity>
          </View>
        ) : claims.length === 0 ? (
          <View style={styles.center}><Text>No claims found.</Text></View>
        ) : (
          <FlatList
            data={claims}
            renderItem={renderItem}
            keyExtractor={(it, idx) => (it?._id ?? it?.id ?? it?.claimId ?? `tmp-${idx}`).toString()}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        )}
      </View>

      <Modal visible={!!rawModalItem} animationType="slide" onRequestClose={() => setRawModalItem(null)}>
        <View style={{ flex: 1, padding: 16 }}>
          <TouchableOpacity onPress={() => setRawModalItem(null)} style={{ marginBottom: 12 }}>
            <Text>Close</Text>
          </TouchableOpacity>
          <ScrollView>
            <Text selectable style={{ fontFamily: 'monospace' }}>{JSON.stringify(rawModalItem, null, 2)}</Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

/* helpers */
function formatDate(d) {
  if (!d) return '-';
  try {
    const dt = new Date(d);
    if (isNaN(dt)) return String(d).slice(0, 10);
    return dt.toLocaleDateString();
  } catch {
    return String(d).slice(0, 10);
  }
}

/* styles */
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f4f4' },
  header: { paddingTop: 16, paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 8, borderRadius: 6, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '700' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, alignItems: 'center', gap: 8, marginBottom: 8 },
  picker: { flex: 1, backgroundColor: '#fff', borderRadius: 6 },
  refreshBtn: { marginLeft: 8, padding: 10, borderRadius: 6, backgroundColor: '#0066cc' },
  container: { flex: 1, paddingHorizontal: 16 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorBox: { backgroundColor: '#fff4f4', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ffd2d2' },
  retryBtn: { marginTop: 12, padding: 10, borderRadius: 6, backgroundColor: '#0066cc' },
  card: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 10, backgroundColor: '#fff', marginBottom: 10, alignItems: 'flex-start' },
  cardLeft: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#e6f0ff' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  claimId: { fontWeight: '700' },
  claimant: { color: '#333', marginTop: 4 },
  metaSmall: { color: '#6b7280', fontSize: 13 },
  actions: { marginTop: 10, flexDirection: 'row', gap: 12 },
  primaryBtn: { padding: 8, borderRadius: 6, backgroundColor: '#007bff', marginRight: 8 },
  primaryBtnText: { color: '#fff' },
  ghostBtn: { padding: 8, borderRadius: 6, backgroundColor: '#f3f4f6' },
  badge: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, marginBottom: 6 },
  badgeText: { fontWeight: '700', fontSize: 12 },
});
