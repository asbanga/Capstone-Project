// JOURNAL ENTRY CARD(I seperated list and card)
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ScrollView, StyleSheet, TextInput, Text } from "react-native";
import { useState } from "react";

export default function JournalListCard(){
    const [text,setText] = useState('')
    return(
        <ScrollView style = {styles.container}>
            <Text>
                Your Experience
            </Text>
            <TextInput placeholder="Write about your experience, what you ordered, what you enjoyed, or anything you want to remember..."
            value={text} onChangeText={setText} maxLength={5000}>

            </TextInput>
        </ScrollView>
    )    };


const styles = StyleSheet.create({
    container: {
        width: 150,
        borderRadius: 30,
        backgroundColor:'#fff',
        position: 'relative',
        left: 8,
        top: 3,
    }
})
