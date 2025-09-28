import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TextInput, Image, TouchableOpacity, Alert, ActivityIndicator, StyleSheet, Linking } from 'react-native';
import axios from 'axios';
import { useRoute, useNavigation, useIsFocused } from '@react-navigation/native';

// React Native ClaimInfo screen (mirrors web ClaimInfo.jsx)
// - Uses same LAN API endpoints
// - Tries primary claim GET then top-level moved collections if not found
// - Posts to /claims/:id/approve and /claims/:id/reject
// - Shows photos, farmer/ticket info, movedInfo and allows opening moved collection via Linking

const BASE = 'http://10.128.115.253:8000/api/v1';
const CLAIM_API_URL = `${BASE}/claims`;
const TICKET_API_URL = `${BASE}/tickets`;
const TOP_APPROVED = `${BASE}/approvedclaims`;
const TOP_REJECTED = `${BASE}/rejectedclaims`;
const CLAIMS_APPROVED = `${CLAIM_API_URL}/approved`;
const CLAIMS_REJECTED = `${CLAIM_API_URL}/rejected`;

export default function ClaimInfoScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const movedRef = useRef(null);

  const claimId = route.params?.claimId ?? route.params?.id ?? route.params?.raw?._id ?? null;

  const [claim, setClaim] = useState(null);
  const [farmer, setFarmer] = useState(null);
  const [loading, setLoading] = useState(Boolean(claimId));
  const [error, setError] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [movedInfo, setMovedInfo] = useState(null);

  const extractClaimFromPayload = (payload) => {
    if (!payload) return null;
    return payload.claim ?? payload ?? null;
  };

  const tryFetchMovedById = async (id) => {
    if (!id) return null;
    const candidates = [
      `${TOP_APPROVED}/${encodeURIComponent(id)}`,
      `${TOP_REJECTED}/${encodeURIComponent(id)}`,
      `${CLAIM_API_URL}/approved/${encodeURIComponent(id)}`,
      `${CLAIM_API_URL}/rejected/${encodeURIComponent(id)}`,
    ];

    for (const url of candidates) {
      try {
        const r = await axios.get(url);
        if (r && (r.status === 200 || r.status === 201)) {
          const doc = extractClaimFromPayload(r.data);
          if (!doc) continue;
          if (url.includes('/approved') && !url.includes('rejected')) return { doc, collection: 'approvedclaims' };
          if (url.includes('/rejected')) return { doc, collection: 'rejectedclaims' };
          return { doc, collection: 'approvedclaims' };
        }
      } catch (e) {
        console.warn('tryFetchMovedById candidate failed:', url, e?.message ?? e);
      }
    }
    return null;
  };

  const fetchClaim = useCallback(async () => {
    if (!claimId) {
      setError('No claimId provided.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // 1) primary
      try {
        const url = `${CLAIM_API_URL}/${encodeURIComponent(claimId)}`;
        const res = await axios.get(url);
        const payload = res?.data ?? null;
        const claimObj = extractClaimFromPayload(payload);
        if (!claimObj) throw new Error('Empty claim payload');
        setClaim(claimObj);
        setRemarks(claimObj?.reviewer_remarks ?? claimObj?.remarks ?? '');

        const ticketId = claimObj?.ticket_id ?? claimObj?.ticketId;
        if (ticketId) {
          try {
            const ticketRes = await axios.get(`${TICKET_API_URL}/${encodeURIComponent(ticketId)}`);
            const ticketObj = ticketRes?.data?.ticket ?? ticketRes?.data ?? null;
            const farmerObj = ticketObj?.farmer ?? ticketObj ?? null;
            setFarmer(farmerObj);
          } catch (ticketErr) {
            console.warn('fetchTicket error:', ticketErr?.message ?? ticketErr);
          }
        }

        setLoading(false);
        return;
      } catch (errPrimary) {
        console.warn('Primary claim fetch failed; trying moved collections', errPrimary?.message ?? errPrimary);
      }

      // 2) moved
      const movedResult = await tryFetchMovedById(claimId);
      if (movedResult && movedResult.doc) {
        setClaim(movedResult.doc);
        setMovedInfo({ collection: movedResult.collection, id: movedResult.doc._id ?? movedResult.doc.id ?? claimId });
        setRemarks(movedResult.doc?.reviewer_remarks ?? movedResult.doc?.remarks ?? '');
        setLoading(false);
        return;
      }

      setError('Claim not found.');
      setClaim(null);
    } catch (e) {
      console.error('fetchClaim error:', e);
      setError('Failed to fetch claim.');
      setClaim(null);
    } finally {
      setLoading(false);
    }
  }, [claimId]);

  useEffect(() => { fetchClaim(); }, [fetchClaim, isFocused]);

  const fmtNum = (n) => (n === null || n === undefined ? '—' : String(n));

  const safeText = (val) => {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val);
    if (Array.isArray(val)) return val.join(', ');
    for (const k of ['name', 'farmer_name', 'mobile_no', 'mobile', 'phone', 'farmer_id', 'village']) {
      if (val && val[k]) return String(val[k]);
    }
    try {
      const s = JSON.stringify(val);
      return s.length > 140 ? s.slice(0, 137) + '...' : s;
    } catch (e) { return '—'; }
  };

  const buildPhotoUrl = (p) => {
    if (!p) return null;
    if (typeof p === 'string' && /^https?:\/\//i.test(p)) return p;
    const cleaned = String(p).replace(/^\/+/, '');
    return `${CLAIM_API_URL}/${cleaned}`.replace(/([^:]\/)\/+/g, '$1');
  };

  const photos = Array.isArray(claim?.photos) ? claim.photos : claim?.photos ? [claim.photos] : [];

  async function performMoveDecision(isApprove, payload = {}) {
    const id = claim?._id ?? claim?.id ?? claimId;
    if (!id) throw new Error('Claim id not available');
    const action = isApprove ? 'approve' : 'reject';
    const url = `${CLAIM_API_URL}/${encodeURIComponent(id)}/${action}`;

    const approverId = payload.approver_id ?? payload.action_by ?? 'mobile_user';
    const body = { approver_id: approverId, remarks: payload.remarks ?? remarks ?? '' };

    try {
      const res = await axios.post(url, body, { headers: { 'Content-Type': 'application/json' } });
      return { ok: true, data: res?.data ?? null };
    } catch (err) {
      console.error('performMoveDecision error:', err);
      const serverMsg = err?.response?.data ?? err?.response?.data?.detail ?? null;
      return { ok: false, error: serverMsg ?? err?.message ?? 'Request failed', status: err?.response?.status ?? null, raw: err };
    }
  }

  const updateClaimStatus = async (newStatus) => {
    const idToUpdate = claim?._id ?? claim?.id ?? claimId;
    if (!idToUpdate) { Alert.alert('Error', 'Claim id not available.'); return; }

    const curStatus = (claim?.status ?? '').toString().toLowerCase();
    if (newStatus === 'approved' && curStatus === 'approved') { Alert.alert('Info', 'This claim is already approved.'); return; }
    if (newStatus === 'rejected' && curStatus === 'rejected') { Alert.alert('Info', 'This claim is already rejected.'); return; }

    const ok = await new Promise((res) => {
      Alert.alert('Confirm', `Are you sure you want to mark this claim as "${newStatus}"?`, [
        { text: 'Cancel', style: 'cancel', onPress: () => res(false) },
        { text: 'Yes', onPress: () => res(true) },
      ]);
    });
    if (!ok) return;

    setActionLoading(true);
    setMovedInfo(null);

    try {
      const approverId = 'mobile_user';
      const payload = { approver_id: approverId, remarks: remarks ?? '' };
      const moveResp = await performMoveDecision(newStatus === 'approved', payload);
      if (!moveResp.ok) {
        Alert.alert('Action failed', String(moveResp.error ?? 'Unknown error'));
        return;
      }

      const moveData = moveResp.data ?? null;
      let movedDoc = moveData && typeof moveData === 'object' ? (moveData.claim ?? moveData.moved ?? null) : null;
      const returnedId = (moveData && (moveData.claim_id ?? moveData.id ?? moveData._id)) ?? idToUpdate;
      const fetched = await tryFetchMovedById(returnedId);
      if (!movedDoc && fetched && fetched.doc) movedDoc = fetched.doc;

      if (movedDoc) {
        setClaim(movedDoc);
        const col = newStatus === 'approved' ? 'approvedclaims' : 'rejectedclaims';
        setMovedInfo({ collection: col, id: movedDoc._id ?? movedDoc.id ?? returnedId });
        // optionally scroll or focus
      } else {
        setClaim((prev) => ({ ...(prev ?? {}), status: newStatus, reviewer_remarks: remarks }));
        const col = newStatus === 'approved' ? 'approvedclaims' : 'rejectedclaims';
        setMovedInfo({ collection: col, id: returnedId });
      }

      const message = moveData?.message ?? moveData?.detail ?? `Claim ${newStatus}.`;
      Alert.alert('Success', String(message));
    } catch (err) {
      console.error('updateClaimStatus error:', err);
      Alert.alert('Action failed', String(err?.message ?? 'Failed to update claim.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => { await updateClaimStatus('approved'); };
  const handleReject = async () => {
    if (!remarks || remarks.trim().length < 3) {
      Alert.alert('Confirm', "You haven't added remarks. Continue without remarks?", [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', onPress: () => updateClaimStatus('rejected') },
      ]);
      return;
    }
    await updateClaimStatus('rejected');
  };

  const openMovedLink = async () => {
    if (!movedInfo) return;
    const topUrl = `${BASE}/${movedInfo.collection}/${encodeURIComponent(movedInfo.id)}`;
    const claimsPath = movedInfo.collection === 'approvedclaims'
      ? `${CLAIM_API_URL}/approved/${encodeURIComponent(movedInfo.id)}`
      : `${CLAIM_API_URL}/rejected/${encodeURIComponent(movedInfo.id)}`;

    try {
      // try top-level first
      await axios.get(topUrl);
      Linking.openURL(topUrl);
      return;
    } catch (e) { console.warn('top-level moved GET failed:', e?.message ?? e); }

    try {
      await axios.get(claimsPath);
      Linking.openURL(claimsPath);
      return;
    } catch (e2) { console.warn('claims-style moved GET failed:', e2?.message ?? e2); }

    // fallback open topUrl
    Linking.openURL(topUrl);
  };

  if (loading) return (
    <View style={styles.center}><ActivityIndicator size="large"/></View>
  );

  if (error || !claim) return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Text>← Back</Text></TouchableOpacity>
        <Text style={styles.title}>Claim</Text>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.container}><Text style={{ padding: 16 }}>{error ?? 'No claim found.'}</Text></View>
    </View>
  );

  const safeDate = (d) => { try { return d ? new Date(d).toLocaleString() : '—'; } catch { return String(d); } };
  const curStatus = (claim?.status ?? '').toString().toLowerCase();

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Text>← Back</Text></TouchableOpacity>
        <Text style={styles.title}>Claim details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.contentWrap}>
        <View style={styles.claimCard}>
          <View style={styles.claimTop}>
            <View>
              <Text style={styles.kicker}>Claim</Text>
              <Text style={styles.claimId}>#{safeText(claim._id ?? claim.id)}</Text>
              <View style={styles.metaRow}>
                <View style={styles.badge}><Text>{safeText(claim.disaster_type ?? claim.disaster ?? 'Disaster')}</Text></View>
              </View>
            </View>
            <View style={styles.actionsTop}>
              {/* <TouchableOpacity onPress={() => Linking.openURL(`${CLAIM_API_URL}/${encodeURIComponent(claim._id ?? claim.id)}/pdf`)} style={styles.ghostBtn}><Text>PDF</Text></TouchableOpacity> */}
              <TouchableOpacity onPress={() => Alert.alert('Raw JSON', JSON.stringify(claim, null, 2))} style={styles.primaryBtn}><Text style={{ color: '#fff' }}>View JSON</Text></TouchableOpacity>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Claim information</Text>
            <View style={styles.grid}>
              <Text style={styles.gridLabel}>Claim amount</Text>
              <Text style={styles.gridValue}>{fmtNum(claim.claim_amount ?? claim.claimAmount)}</Text>

              <Text style={styles.gridLabel}>Status</Text>
              <Text style={styles.gridValue}>{safeText(claim.status)}</Text>

              <Text style={styles.gridLabel}>Reported on</Text>
              <Text style={styles.gridValue}>{safeDate(claim.created_at ?? claim.createdAt ?? claim.date)}</Text>

              <Text style={styles.gridLabel}>Estimated loss</Text>
              <Text style={styles.gridValue}>{fmtNum(claim.estimated_loss_amount ?? claim.estimatedLossAmount)}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes / Reviewer remarks</Text>
            <TextInput
              multiline
              numberOfLines={4}
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Add reviewer remarks (visible in audit trail)..."
              style={styles.textarea}
              editable={!actionLoading}
            />

            <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'center' }}>
              <TouchableOpacity onPress={handleApprove} disabled={actionLoading || curStatus === 'approved'} style={[styles.approveBtn, (actionLoading||curStatus==='approved') && { opacity: 0.6 }]}>
                <Text style={{ color: '#fff' }}>{actionLoading ? 'Processing...' : (curStatus === 'approved' ? 'Already approved' : 'Approve Claim')}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleReject} disabled={actionLoading || curStatus === 'rejected'} style={[styles.rejectBtn, (actionLoading||curStatus==='rejected') && { opacity: 0.6 }]}>
                {/* <Text style={{ color: '#fff' }}>{actionLoading ? 'Processing...' : (curStatus === 'rejected' ? 'Already rejected' : 'Reject Claim')}</Text> */}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setRemarks('')} style={styles.smallBtn}><Text>Clear</Text></TouchableOpacity>

            </View>

            {movedInfo && (
              <View ref={movedRef} style={{ marginTop: 12 }}>
                <Text style={{ color: '#065f46', fontWeight: '700' }}>Moved to {movedInfo.collection}</Text>
                <View style={{ flexDirection: 'row', marginTop: 6 }}>
                  <TouchableOpacity onPress={openMovedLink} style={styles.smallBtn}><Text>Open moved document</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => Linking.openURL(`${BASE}/${movedInfo.collection}`)} style={styles.smallBtn}><Text>Open collection</Text></TouchableOpacity>
                </View>
              </View>
            )}

          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Photos</Text>
            <View style={styles.gallery}>
              {photos.length === 0 && <Text style={styles.empty}>No photos available</Text>}
              {photos.map((p, i) => {
                const src = buildPhotoUrl(p);
                return <Image key={i} source={{ uri: src }} style={styles.galleryImage} />;
              })}
            </View>
          </View>

        </View>

        <View style={styles.sideCard}>
          <Text style={{ color: '#6b7280', fontSize: 12 }}>Ticket</Text>
          <Text style={{ fontWeight: '800', marginTop: 6 }}>{safeText(claim.ticket_id ?? claim.ticketId ?? '—')}</Text>

          <View style={{ height: 1, backgroundColor: '#eee', marginVertical: 12 }} />

          <Text style={{ fontWeight: '700', marginBottom: 8 }}>Farmer</Text>
          {farmer ? (
            <>
              <Text>Name: {safeText(farmer.name ?? farmer.farmer_name)}</Text>
              <Text>Farmer ID: {safeText(farmer.farmer_id ?? farmer._id)}</Text>
              <Text>Mobile: {safeText(farmer.mobile_no ?? farmer.mobile)}</Text>
              <Text>Location: {safeText({ village: farmer.village, sub_district: farmer.sub_district, district: farmer.district, state: farmer.state })}</Text>
              <TouchableOpacity onPress={() => { const tid = claim.ticket_id ?? claim.ticketId; if (tid) navigation.navigate('Ticket', { ticketId: tid }); }} style={[styles.smallBtn, { marginTop: 10 }]}><Text>Open Ticket</Text></TouchableOpacity>
            </>
          ) : (
            <Text style={{ color: '#6b7280' }}>No farmer data available</Text>
          )}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f7fb' },
  header: { padding: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 8, borderRadius: 8, backgroundColor: '#fff' },
  title: { fontSize: 18, fontWeight: '700' },
  contentWrap: { padding: 16 },
  claimCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12 },
  claimTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: '#6b7280', textTransform: 'uppercase', fontSize: 12 },
  claimId: { fontSize: 20, fontWeight: '800' },
  metaRow: { marginTop: 8 },
  badge: { backgroundColor: '#fff7ed', padding: 6, borderRadius: 999 },
  actionsTop: { flexDirection: 'row', gap: 8 },
  primaryBtn: { backgroundColor: '#0ea5a4', padding: 8, borderRadius: 8 },
  ghostBtn: { borderWidth: 1, borderColor: '#e6eef7', padding: 8, borderRadius: 8, marginRight: 8 },
  section: { marginTop: 12 },
  sectionTitle: { fontWeight: '700', marginBottom: 8 },
  grid: { },
  gridLabel: { color: '#6b7280', fontWeight: '700' },
  gridValue: { fontWeight: '600', marginBottom: 6 },
  textarea: { backgroundColor: '#fff', borderColor: '#e6e9ee', borderWidth: 1, padding: 10, borderRadius: 8, minHeight: 88, textAlignVertical: 'top' },
  approveBtn: { backgroundColor: '#10b981', padding: 10, borderRadius: 8, marginRight: 8 },
//   rejectBtn: { backgroundColor: '#ef4444', padding: 10, borderRadius: 8, marginRight: 8 },
  smallBtn: { padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#e6e9ee', backgroundColor: '#fff' },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  galleryImage: { width: 160, height: 110, borderRadius: 8, marginRight: 8, marginBottom: 8, backgroundColor: '#eee' },
  empty: { color: '#6b7280' },
  sideCard: { backgroundColor: '#fff', padding: 12, borderRadius: 12, marginTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
