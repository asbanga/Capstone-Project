// JOURNAL ENTRY CARD
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ReactNode } from "react";
import { View, StyleSheet, Text } from "react-native";

interface jorCardProps{

  resturant: ReactNode;
}




export default function JournalEntryCard({resturant} : jorCardProps){
    return(
        <View style = {styles.jorCard}>
        <Text style = {styles.jorRest}>
            {resturant}
        </Text>
        </View>
    )    };


const styles = StyleSheet.create({
    jorCard: {
        borderRadius: 6,
        elevation: 3,
        backgroundColor: "#fff",
        shadowOffset: { width: 1, height: 1 },
        shadowColor: "#333",
        shadowOpacity: 0.3,
        shadowRadius: 2,
        marginHorizontal: 4,
        marginVertical: 6,
    },
    jorRest: {
        fontSize: 18,
        color: 'rgba(16, 64, 153, 0.64)',
    }
    
})