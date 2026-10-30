// JOURNAL ENTRY CARD
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ReactNode } from "react";
import { View, StyleSheet, Text } from "react-native";

export {};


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
    jorStatus: {

    },
    jorNotes: {
        fontSize: 12
    },
    jorRest: {

    },
    
})