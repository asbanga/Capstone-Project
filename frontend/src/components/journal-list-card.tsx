/**
 * Journal List Card
 *
 * Provides a scrollable text entry area for recording a restaurant
 * experience. Stores the input in local component state and limits
 * entries to 5,000 characters.
 *
 * This component handles text input only. It does not retrieve
 * or persist journal entries through the backend.
 */

import { ScrollView, StyleSheet, TextInput, Text } from "react-native";
import { useState } from "react";

export default function JournalListCard() {
    const [text, setText] = useState('')
    return (
        <ScrollView style={styles.container}>
            <Text>
                Your Experience
            </Text>
            <TextInput placeholder="Write about your experience, what you ordered, what you enjoyed, or anything you want to remember..."
                value={text} onChangeText={setText} maxLength={5000}>

            </TextInput>
        </ScrollView>
    )
};


const styles = StyleSheet.create({
    container: {
        width: 150,
        borderRadius: 30,
        backgroundColor: '#fff',
        position: 'relative',
        left: 8,
        top: 3,
    }
})
