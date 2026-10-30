// JOURNAL ENTRY CARD
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ReactNode, useState } from "react";
import { View, ScrollView, StyleSheet, Text } from "react-native";

interface jorCardProps{
  date: ReactNode;
  resturant: ReactNode;
  status: ReactNode;
  notes: ReactNode;
}




export default function JournalEntryCard({date,resturant,status,notes} : jorCardProps){
    return(
        <ScrollView style = {styles.jorCard}>
          <View style={styles.jorLeft}>
            <Text style = {styles.jorDCreate}>
                {date}
            </Text>
        </View>
        <Text style = {styles.jorRest}>
            {resturant}
        </Text>
        <Text style = {styles.jorStatus}>
            {status}
        </Text>
        <Text style = {styles.jorNotes}>
            {notes}
        </Text>
        
        
        </ScrollView>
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
        marginVertical: 2,
    },
    jorStatus: {
        fontSize: 18
    },
    jorNotes: {
        fontSize: 12,
        color: '#000'

    },
    jorRest: {
        fontSize: 18,
        color: 'rgba(16, 64, 153, 0.64)',
    },
    jorDCreate: {
        fontSize: 8,
        color: '#000',
    },
    jorLeft: {
        flex: 1,
        width: 100,
    }
    
})