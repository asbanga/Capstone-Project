import { View, StyleSheet} from "react-native";
<<<<<<< HEAD
<<<<<<< HEAD
import Ionicons from '@expo/vector-icons/Ionicons';
=======
import Ionicons from "@react-native-vector-icons/ionicons";
>>>>>>> fd16b6f ( resturant card 1.0.6(removed unused calls) googleRating-->google-rating journal-list-card 1.0.0)
=======
import Ionicons from "@react-native-vector-icons/ionicons";
>>>>>>> 6236af5cb68d3a76f25440106771392c6db8ef6a




function fullstar(){
     return(
        <View>
            <Ionicons style = {{textAlign: 'center', top: 5
            }} name="star" size={20} color={'#2d2faf86'}></Ionicons>
        </View>
    )
}

function halfstar(){
     return(
        <View>
            <Ionicons style = {{textAlign: 'center', top: 5
            }} name="star-half-outline" size={20} color={'#2d2faf86'}></Ionicons>
        </View>
    )
}

const rating = (value : number) => {
    if(value >= 0.5 && value < 1){
        return(
            <View style = {styles.container}>
                {halfstar()}
            </View>
        )
    }
    if(value >= 1 && value < 1.5){
        return(
            <View style = {styles.container}>
                {fullstar()}
            </View>
        )
    }
    if(value >= 1.5 && value < 2){
        return(
            <View style = {styles.container}>
                {fullstar()}{halfstar()}
            </View>
        )
    }
    if(value >= 2 && value < 2.5){
        return(
            <View style = {styles.container}>
                {fullstar()}{fullstar()}
            </View>
        )
    }
    if(value >= 2.5 && value < 3){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {halfstar()}
            </View>
        )
    }
    if(value >= 3 && value < 3.5){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {fullstar()}
            </View>
        )
    }
    if(value >= 3.5 && value < 4){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {fullstar()} {halfstar()}
            </View>
        )
    }
    if(value >= 4 && value < 4.5){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {fullstar()} {fullstar()}
            </View>
        )
    }
    if(value >= 4.5 && value < 5){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {fullstar()} {fullstar()} {halfstar()}
            </View>
        )
    }
    if(value >= 5){
        return(
            <View style = {styles.container}>
                {fullstar()} {fullstar()} {fullstar()} {fullstar()} {fullstar()}
            </View>
        )
    }
}

const styles = StyleSheet.create({
    container: {
        width: 30,
        height: 30,
        borderRadius: 50,
        position: 'absolute',
        left: 10,
        top: 8,
        flexDirection: 'row',
    }
})

export default rating