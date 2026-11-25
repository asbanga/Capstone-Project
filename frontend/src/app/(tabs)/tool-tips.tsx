import { StyleSheet, View, Text, SafeAreaView } from "react-native";
import { ThemedText } from "../../components/themed-text";


export default function toolScreen(){
    return(
        <SafeAreaView style = {styles.container}>
            <ThemedText type="subtitle"> Tool Tips</ThemedText>
            <View style = {styles.toolCard}>
                <Text style = {styles.textcolor}>
                    The Map scans your area (with your permission) to show you what restaurants are in your location and desired radius.
                </Text>
            </View>
            <View style = {styles.toolCard}>
                <Text style = {styles.textcolor}>
                    Even without your permission we have a default area
                </Text>
            </View>
        </SafeAreaView>
    );
}











const styles = StyleSheet.create({
    container: {
    flex: 1,
    backgroundColor: '#111111',
    paddingHorizontal: 10,
    justifyContent: 'center'
    
  },
  toolCard: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#fff",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
    textcolor: {
    color: '#111111',
  }
})