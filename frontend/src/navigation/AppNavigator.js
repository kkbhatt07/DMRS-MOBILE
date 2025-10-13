// src/navigation/AppNavigator.js
import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import AsyncStorage from "@react-native-async-storage/async-storage";

import SplashScreen from "../screens/SplashScreen";
import LanguageScreen from "../screens/LanguageScreen";
import UserTypeScreen from "../screens/UserTypeScreen";
import FarmerLoginScreen from "../screens/FarmerScreen/FarmerLoginScreen";
// import SahayakLoginScreen from "../screens/SahayakLoginScreen";
import OtpScreen from "../screens/OtpScreen";
import FarmerHomeScreen from "../screens/FarmerScreen/FarmerHomeScreen";
import ReportAnIncident from "../screens/FarmerScreen/ReportAnIncident";
import FarmerPhotoScreen from "../screens/FarmerScreen/FarmerPhotoScreen";
import FarmerInfoScreen from "../screens/FarmerScreen/FarmerInfoScreen";
import FarmInfoScreen from "../screens/FarmerScreen/FarmInfoScreen";
import PicturesScreen from "../screens/PicturesScreen";
import * as EmergencyFlow from "../screens/FarmerScreen/EmergencyFlow";
import FarmerDashboardScreen from "../screens/FarmerScreen/FarmerDashboardScreen";
import { PhotosProvider } from "../state/PhotosContext";
import StateLoginScreen from "../screens/StateScreen/StateLoginScreen";
import StateOTPScreen from "../screens/StateScreen/StateOTPScreen";
import StateHomeScreen from "../screens/StateScreen/StateHomeScreen";
import AllClaimsScreen from "../screens/StateScreen/AllClaimsScreen";
// import TicketsProgressScreen from "../screens/TicketsProgressScreen";
import StateTicketsDashboard from "../screens/StateScreen/StateTicketsDashboard";
import FarmersClaimsStatus from "../screens/FarmersClaimsStatus";
import FarmerMapReportScreen from "../screens/FarmerScreen/FarmerMapReportScreen";
// import TicketInfoScreen from "../screens/TicketInfoScreen";
  import TicketListScreen from "../screens/TicketListScreen";
import TicketDetailScreen from "../screens/TicketDetailScreen";
import StateAssessmentScreen from "../screens/Assessment/StateAssessmentScreen";
import ClaimsList from "../screens/StateScreen/ClaimListScreen";
import ClaimInfoScreen from "../screens/ClaimInfoScreen";
import FarmerAdvisoryScreen from "../screens/FarmerScreen/FarmerAdvisoryScreen";
import AdminHomeScreen from "../screens/AdminScreen/AdminHomeScreen";
import ForecastingSurveyScreen from "../screens/ForecastingSurveyScreen";
import CheckAssessments from "../screens/AdminScreen/CheckAssessments";
import AdminClaimInfo from "../screens/AdminScreen/AdminClaimInfo";
import TicketStatus from "../screens/FarmerScreen/TicketStatus";
import AdminLogin from "../screens/AdminScreen/AdminLogin"
import ChatbotScreen from "../screens/FarmerScreen/ChatbotScreen";
// src/navigation/AppNavigator.js
// import TicketsListScreen from "../screens/TicketsListScreen";



const Stack = createStackNavigator();
const PERSISTENCE_KEY = "NAVIGATION_STATE_V1";

export default function AppNavigator() {
  const [isReady, setIsReady] = useState(false);
  const [initialState, setInitialState] = useState();

  useEffect(() => {
    const restore = async () => {
      try {
        const saved = await AsyncStorage.getItem(PERSISTENCE_KEY);
        if (saved) setInitialState(JSON.parse(saved));
      } finally {
        setIsReady(true);
      }
    };
    restore();
  }, []);

  if (!isReady) return null;

  return (
    <PhotosProvider>
      <NavigationContainer
        initialState={initialState}
        onStateChange={(state) =>
          AsyncStorage.setItem(PERSISTENCE_KEY, JSON.stringify(state))
        }
      >
        <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Language" component={LanguageScreen} />
          <Stack.Screen name="UserType" component={UserTypeScreen} />
          <Stack.Screen name="FarmerLogin" component={FarmerLoginScreen} />
          {/* <Stack.Screen name="SahayakLogin" component={SahayakLoginScreen} /> */}
          <Stack.Screen name="Otp" component={OtpScreen} />
          <Stack.Screen name="FarmerHomeScreen" component={FarmerHomeScreen} />
          <Stack.Screen name="ReportAnIncident" component={ReportAnIncident} />
          <Stack.Screen name="FarmerPhoto" component={FarmerPhotoScreen} />
          <Stack.Screen name="FarmerInfo" component={FarmerInfoScreen} />
          <Stack.Screen name="FarmInfo" component={FarmInfoScreen} />
          <Stack.Screen name="Pictures" component={PicturesScreen} />
          <Stack.Screen name="Emergency" component={EmergencyFlow.EmergencyScreen} />
          <Stack.Screen name="CallingEmergency" component={EmergencyFlow.CallingEmergencyScreen} />
          <Stack.Screen name="FarmerDashboard" component={FarmerDashboardScreen} />
          <Stack.Screen name="StateLogin" component={StateLoginScreen} />
        <Stack.Screen name="StateOTP" component={StateOTPScreen} />
        <Stack.Screen name="StateHome" component={StateHomeScreen} />
        <Stack.Screen name="AllClaims" component={AllClaimsScreen} />
        {/* <Stack.Screen name="TicketsProgress" component={TicketsProgressScreen} /> */}
        <Stack.Screen name="StateTickets" component={StateTicketsDashboard} options={{ headerShown: false }}/>
        <Stack.Screen name="FarmersClaimsStatus" component={FarmersClaimsStatus} />
        <Stack.Screen name="FarmerMapReport" component={FarmerMapReportScreen} options={{ headerShown: false }}/>
        <Stack.Screen name="TicketList" component={TicketListScreen} />
        <Stack.Screen name="TicketDetail" component={TicketDetailScreen} />
        <Stack.Screen name="Assessment" component={StateAssessmentScreen} />
        <Stack.Screen name="ClaimList" component={ClaimsList} />
        <Stack.Screen name="ClaimInfo" component={ClaimInfoScreen} />
        <Stack.Screen name="FarmerAdvisoryScreen" component={FarmerAdvisoryScreen} />
        <Stack.Screen name="AdminHome" component={AdminHomeScreen} />
        <Stack.Screen name="ForecastingSurvey" component={ForecastingSurveyScreen} />
        <Stack.Screen name="CheckAssessments" component={CheckAssessments} />
        <Stack.Screen name="AdminClaimInfo" component={AdminClaimInfo} />
        <Stack.Screen name="TicketStatus" component={TicketStatus} />
        <Stack.Screen name="AdminLogin" component={AdminLogin} />
        <Stack.Screen name="ChatbotScreen" component={ChatbotScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </PhotosProvider>
  );
}
