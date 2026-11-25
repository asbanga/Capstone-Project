import { View, StyleSheet } from 'react-native'
import {Ionicons} from '@react-native-vector-icons/ionicons'


export default function ToolTips(){
    return(
        <View style = {styles.container}>
            <Ionicons style = {{textAlign: 'center', top: 10
            }} name="construct-outline" size={30} color={'#fff'}></Ionicons>
        </View>
    )
};

const styles = StyleSheet.create({
    container: {
        width: 46,
        height: 46,
        borderRadius: 70,
        backgroundColor: '#151515',
        borderColor: '#888888',
        position: 'absolute',
        left: 10,
        top: 8,
    }
})