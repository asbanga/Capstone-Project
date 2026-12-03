/**
 * Journal Entry Card
 *
 * Provides a reusable container for displaying a restaurant name
 * within a styled card.
 *
 * Currently accepts restaurant content through the resturant prop.
 * Additional journal information and interactions are not implemented.
 * This component handles presentation only and makes no API requests.
 */

import { ReactNode } from "react";
import { View, StyleSheet, Text } from "react-native";

interface jorCardProps {

    resturant: ReactNode;
}


export default function JournalEntryCard({ resturant }: jorCardProps) {
    return (
        <View style={styles.jorCard}>
            <Text style={styles.jorRest}>
                {resturant}
            </Text>
        </View>
    )
};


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