// JOURNAL ENTRY CARD(I seperated list and card)
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ScrollView, StyleSheet, TextInput, Text } from "react-native";
import { useState } from "react";

export default function JournalWriteCard(){
    const [text,setText] = useState('')
    return(
        <ScrollView style = {styles.journalInput}>
            <Text style = {styles.experience}>
                Your Experience
            </Text>
            <TextInput placeholder="Write about your experience, what you ordered, what you enjoyed, or anything you want to remember..."
            value={text} onChangeText={setText} maxLength={5000} multiline style = {styles.experience}>
            </TextInput>
            <Text style = {styles.characterCount}>
                {text.length} / 5000
            </Text>
        </ScrollView>
    )    };


const styles = StyleSheet.create({
journalInput: {
    minHeight: 116,
    minWidth: 275,
    maxWidth: 275,
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 5,
    color: '#ffffff',
    fontSize: 14,
    padding: 11,
    backgroundColor: '#151515',
  },
experience: {
    color: '#fff',
},
characterCount: {
    color: '#888888',
    fontSize: 10,
    textAlign: 'right',
    marginTop: 8,
  },
})
