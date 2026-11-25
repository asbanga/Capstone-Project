// JOURNAL ENTRY CARD
// TODO: Create a reusable journal entry list/card component.
// Display status, notes, and any other required journal information.
// Keep API calls out of this component.
import { ReactNode, useState} from "react";
import { View, StyleSheet, Text, TextInput } from "react-native";

interface jorCardProps{

  resturant: string;
}

export default function JournalEntryCard({resturant} : jorCardProps){
    const [text,setText] = useState('')
    return(
        <View style = {styles.restaurantItem}>
            
        <TextInput placeholder = {resturant} placeholderTextColor='#fff' value={text} onChangeText={setText} maxLength={70} style = {styles.textcolor}>

        </TextInput>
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
   restaurantItem: {
    //width: '90%',
    //alignSelf: 'center',
    minHeight: 42,
    borderWidth: 1,
    borderColor: '#888888',
    backgroundColor: '#171717',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 3,
    marginHorizontal: 15,
  },
  textcolor: {
    color: '#fff',
  }

    
})