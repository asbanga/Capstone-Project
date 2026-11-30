import { StyleSheet, View, Text, SafeAreaView } from "react-native";
import { ThemedText } from "../../components/themed-text";


export default function toolScreen(){
    return(
        <SafeAreaView style = {styles.container}>
            <ThemedText type="subtitle"> Tool Tips</ThemedText>
            <View style = {styles.toolCard1}>
                <Text style = {styles.textcolor1}>
                    The Map scans your area (with your permission) to show you what restaurants are in your location and desired radius.
                </Text>
            </View>
            <View style = {styles.toolCard2}>
                <Text style = {styles.textcolor2}>
                    Even without your permission we have a default area located in Birmingham.
                </Text>
            </View>
            <View style = {styles.toolCard3}>
                <Text style = {styles.textcolor3}>
                    You can use the Journal feature to keep track of what restaurants you've visited and put down your thoughts.
                </Text>
            </View>
            <View style = {styles.toolCard4}>
                <Text style = {styles.textcolor4}>
                    You can only use the Journal feature if you create an account and login.
                </Text>
            </View>
            <View style = {styles.toolCard5}>
                <Text style = {styles.textcolor5}>
                    You can create a Journal entry from the restaurant card that appears on the pin.
                </Text>
            </View>
            <View style = {styles.toolCard6}>
                <Text style = {styles.textcolor6}>
                    Keep a look out for any of the amazing updates coming soon! Just look at the action tab when the app is updated.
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
  toolCard1: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#FCCB06",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
    toolCard2: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#A4161A",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
     toolCard3: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#C0C0C0",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
        toolCard4: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#008080",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
     toolCard5: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#C9A227",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
    toolCard6: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#0022FF",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 10,
        
    },
    textcolor1: {
    color: '#0022FF',
  },
  textcolor2: {
    color: '#C9A227',
  },
  textcolor3: {
    color: '#008080',
  },
  textcolor4: {
    color: '#C0C0C0',
  },
  textcolor5: {
    color: '#A4161A',
  },
  textcolor6: {
    color: '#FCCB06',
  },
})