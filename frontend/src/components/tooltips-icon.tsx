<<<<<<< HEAD
<<<<<<< HEAD
import Ionicons from '@expo/vector-icons/Ionicons';
=======
import {Ionicons} from '@react-native-vector-icons/ionicons'
>>>>>>> bffb680 ( resturant card 1.0.5 tooltips-icon 1.0.0 googleRating 1.0.0)
=======
import {Ionicons} from '@react-native-vector-icons/ionicons'
>>>>>>> 6236af5cb68d3a76f25440106771392c6db8ef6a
import { View, StyleSheet } from 'react-native';


export default function ToolTips(){
    return(
        <View style = {styles.container}>
            <Ionicons style = {{textAlign: 'center', top: 5
            }} name="construct-outline" size={20} color={'#fff'}></Ionicons>
        </View>
    )
};

const styles = StyleSheet.create({
    container: {
        width: 30,
        height: 30,
        borderRadius: 50,
        backgroundColor: '#3f3d3d4d',
        position: 'absolute',
        left: 10,
        top: 8,
    }
})