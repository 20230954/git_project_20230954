package com.example.a11rd

import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.ImageView
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    lateinit var button: Button
    lateinit var imageView1: ImageView
    lateinit var imageView2: ImageView

    var isImagesVisible = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContentView(R.layout.activity_main)

        button = findViewById(R.id.button)
        imageView1 = findViewById(R.id.imageView1)
        imageView2 = findViewById(R.id.imageView2)

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main)) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }
    }


    fun onButtonClick(view: View) {
        if (!isImagesVisible) {
            imageView1.visibility = View.VISIBLE
            imageView2.visibility = View.VISIBLE
            button.text = "사진닫기"
            isImagesVisible = true
        } else {
            imageView1.visibility = View.GONE
            imageView2.visibility = View.GONE
            button.text = "버튼"
            isImagesVisible = false
        }
    }
}